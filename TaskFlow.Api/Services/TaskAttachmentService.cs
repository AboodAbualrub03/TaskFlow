using System.Data;
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.TaskAttachments;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class TaskAttachmentService : ITaskAttachmentService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly IFileStorageService _fileStorage;

    private const long MaxFileSize = 10 * 1024 * 1024;

    private static readonly Dictionary<string, string>
        AllowedFileTypes = new(StringComparer.OrdinalIgnoreCase)
        {
            { ".pdf", "application/pdf" },
            { ".png", "image/png" },
            { ".jpg", "image/jpeg" },
            { ".jpeg", "image/jpeg" }
        };

    public TaskAttachmentService(
        AppDbContext db,
        ICurrentUserService currentUser,
        IFileStorageService fileStorage)
    {
        _db = db;
        _currentUser = currentUser;
        _fileStorage = fileStorage;
    }

    // ==========================================
    // GET ALL ATTACHMENTS
    // ==========================================

    public async Task<List<TaskAttachmentResponseDto>>
        GetAllAsync(int taskId)
    {
        await EnsureTaskAccessAsync(taskId);

        return await _db.TaskAttachments
            .AsNoTracking()
            .Where(a =>
                a.WorkTaskId == taskId &&
                a.WorkTask.Project.CompanyId ==
                    _currentUser.CompanyId)
            .OrderByDescending(a => a.UploadedAt)
            .Select(a => new TaskAttachmentResponseDto
            {
                Id = a.Id,
                FileName = a.FileName,
                ContentType = a.ContentType,
                FileSize = a.FileSize,
                WorkTaskId = a.WorkTaskId,
                UploadedByUserId = a.UploadedByUserId,
                UploadedByUserName =
                    a.UploadedByUser.FirstName + " " +
                    a.UploadedByUser.LastName,
                UploadedAt = a.UploadedAt
            })
            .ToListAsync();
    }

    // ==========================================
    // GET ATTACHMENT BY ID
    // ==========================================

    public async Task<TaskAttachmentResponseDto>
        GetByIdAsync(int taskId, int id)
    {
        await EnsureTaskAccessAsync(taskId);

        var attachment =
            await GetAttachmentAsync(taskId, id);

        return MapToResponse(attachment);
    }

    // ==========================================
    // UPLOAD ATTACHMENT
    // ==========================================

    public async Task<TaskAttachmentResponseDto>
        UploadAsync(
            int taskId,
            UploadTaskAttachmentRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureTaskAccessAsync(taskId);

        var file = dto.File;

        if (file is null || file.Length == 0)
        {
            throw new ArgumentException(
                "A valid file is required.");
        }

        if (file.Length > MaxFileSize)
        {
            throw new ArgumentException(
                "File size must not exceed 10 MB.");
        }

        var originalFileName = Path.GetFileName(
            file.FileName.Replace('\\', '/'));

        if (string.IsNullOrWhiteSpace(originalFileName) ||
            originalFileName.Length > 255 ||
            originalFileName.Any(char.IsControl))
        {
            throw new ArgumentException(
                "Invalid file name.");
        }

        var extension = Path.GetExtension(
            originalFileName).ToLowerInvariant();

        if (!AllowedFileTypes.TryGetValue(
                extension, out var contentType))
        {
            throw new ArgumentException(
                "This file type is not allowed.");
        }

        await using var input = file.OpenReadStream();

        using var buffer = new MemoryStream();

        var chunk = new byte[81920];

        int bytesRead;

        while ((bytesRead = await input.ReadAsync(
                   chunk.AsMemory())) > 0)
        {
            if (buffer.Length + bytesRead > MaxFileSize)
            {
                throw new ArgumentException(
                    "File size must not exceed 10 MB.");
            }

            await buffer.WriteAsync(
                chunk.AsMemory(0, bytesRead));
        }

        var fileBytes = buffer.ToArray();

        if (!HasValidFileSignature(
                extension, fileBytes))
        {
            throw new ArgumentException(
                "File content does not match its extension.");
        }

        Directory.CreateDirectory(_fileStorage.StoragePath);

        var storedFileName =
            Guid.NewGuid().ToString("N") + extension;

        var fullPath = _fileStorage.GetSafeFilePath(storedFileName);

        var attachment = new TaskAttachment
        {
            FileName = originalFileName,
            StoredFileName = storedFileName,
            FilePath = storedFileName,
            ContentType = contentType,
            FileSize = fileBytes.LongLength,
            WorkTaskId = taskId,
            UploadedByUserId = _currentUser.UserId,
            UploadedAt = DateTime.UtcNow
        };

        bool fileCreated = false;
        bool commitStarted = false;

        try
        {
            await using (var output = new FileStream(
                fullPath,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None))
            {
                fileCreated = true;

                await output.WriteAsync(
                    fileBytes.AsMemory());
            }

            _db.TaskAttachments.Add(attachment);

            await _db.SaveChangesAsync();

            await _db.Entry(attachment)
                .Reference(a => a.UploadedByUser)
                .LoadAsync();

            var response = MapToResponse(attachment);

            commitStarted = true;

            await transaction.CommitAsync();

            return response;
        }
        catch
        {
            // If commit fails, its outcome may be uncertain.
            // Keep the file for later reconciliation.

            if (fileCreated && !commitStarted)
            {
                _fileStorage.TryDeleteFile(storedFileName);
            }

            throw;
        }
    }

    // ==========================================
    // DOWNLOAD ATTACHMENT
    // ==========================================

    public async Task<TaskAttachmentDownloadDto>
        DownloadAsync(int taskId, int id)
    {
        await EnsureTaskAccessAsync(taskId);

        var attachment =
            await GetAttachmentAsync(taskId, id);

        var fullPath = _fileStorage.GetSafeFilePath(attachment.StoredFileName);

        try
        {
            var stream = new FileStream(
                fullPath,
                FileMode.Open,
                FileAccess.Read,
                FileShare.Read | FileShare.Delete);

            return new TaskAttachmentDownloadDto
            {
                FileStream = stream,
                FileName = attachment.FileName,
                ContentType = attachment.ContentType
            };
        }
        catch (FileNotFoundException)
        {
            throw new KeyNotFoundException(
                "Attachment file was not found.");
        }
        catch (DirectoryNotFoundException)
        {
            throw new KeyNotFoundException(
                "Attachment file was not found.");
        }
    }

    // ==========================================
    // DELETE ATTACHMENT
    // ==========================================

    public async Task DeleteAsync(int taskId, int id)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        var task = await EnsureTaskAccessAsync(taskId);

        var attachment =
            await GetAttachmentAsync(taskId, id);

        var isOwner =
            attachment.UploadedByUserId ==
            _currentUser.UserId;

        var isAdmin =
            _currentUser.Role == UserRole.Admin.ToString();

        var isProjectManager = false;

        if (_currentUser.Role ==
            UserRole.Manager.ToString())
        {
            isProjectManager =
                await _db.ProjectMembers.AnyAsync(pm =>
                    pm.ProjectId == task.ProjectId &&
                    pm.UserId == _currentUser.UserId &&
                    pm.User.CompanyId ==
                        _currentUser.CompanyId &&
                    pm.User.IsActive &&
                    pm.Role ==
                        ProjectMemberRole.ProjectManager);
        }

        if (!isOwner && !isAdmin && !isProjectManager)
        {
            throw new UnauthorizedAccessException(
                "You do not have permission to delete this attachment.");
        }

        var storedFileName = attachment.StoredFileName;

        _fileStorage.GetSafeFilePath(storedFileName);

        _db.TaskAttachments.Remove(attachment);

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        _fileStorage.TryDeleteFile(storedFileName);
    }

    // ==========================================
    // CHECK TASK ACCESS
    // ==========================================

    private async Task<WorkTask>
        EnsureTaskAccessAsync(int taskId)
    {
        var task = await _db.WorkTasks
            .AsNoTracking()
            .FirstOrDefaultAsync(t =>
                t.Id == taskId &&
                t.Project.CompanyId ==
                    _currentUser.CompanyId);

        if (task is null)
        {
            throw new KeyNotFoundException(
                "Task was not found.");
        }

        var isActiveUser = await _db.Users.AnyAsync(u =>
            u.Id == _currentUser.UserId &&
            u.CompanyId == _currentUser.CompanyId &&
            u.IsActive);

        if (!isActiveUser)
        {
            throw new UnauthorizedAccessException(
                "User account is unavailable.");
        }

        if (_currentUser.Role ==
            UserRole.Admin.ToString())
        {
            return task;
        }

        var isMember =
            await _db.ProjectMembers.AnyAsync(pm =>
                pm.ProjectId == task.ProjectId &&
                pm.UserId == _currentUser.UserId &&
                pm.User.CompanyId ==
                    _currentUser.CompanyId &&
                pm.User.IsActive);

        if (!isMember)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        return task;
    }

    // ==========================================
    // GET ATTACHMENT ENTITY
    // ==========================================

    private async Task<TaskAttachment>
        GetAttachmentAsync(int taskId, int id)
    {
        var attachment = await _db.TaskAttachments
            .Include(a => a.UploadedByUser)
            .FirstOrDefaultAsync(a =>
                a.Id == id &&
                a.WorkTaskId == taskId &&
                a.WorkTask.Project.CompanyId ==
                    _currentUser.CompanyId);

        if (attachment is null)
        {
            throw new KeyNotFoundException(
                "Attachment was not found.");
        }

        return attachment;
    }

    // ==========================================
    // VALIDATE FILE SIGNATURE
    // ==========================================

    private static bool HasValidFileSignature(
        string extension,
        byte[] bytes)
    {
        return extension switch
        {
            ".pdf" => bytes.AsSpan().StartsWith(
                new byte[]
                {
                    0x25, 0x50, 0x44, 0x46, 0x2D
                }),

            ".png" => bytes.AsSpan().StartsWith(
                new byte[]
                {
                    0x89, 0x50, 0x4E, 0x47,
                    0x0D, 0x0A, 0x1A, 0x0A
                }),

            ".jpg" or ".jpeg" =>
                bytes.AsSpan().StartsWith(
                    new byte[]
                    {
                        0xFF, 0xD8, 0xFF
                    }),

            _ => false
        };
    }

    // ==========================================
    // MAP ENTITY TO RESPONSE DTO
    // ==========================================

    private static TaskAttachmentResponseDto
        MapToResponse(TaskAttachment attachment)
    {
        return new TaskAttachmentResponseDto
        {
            Id = attachment.Id,
            FileName = attachment.FileName,
            ContentType = attachment.ContentType,
            FileSize = attachment.FileSize,
            WorkTaskId = attachment.WorkTaskId,
            UploadedByUserId =
                attachment.UploadedByUserId,
            UploadedByUserName =
                attachment.UploadedByUser.FirstName + " " +
                attachment.UploadedByUser.LastName,
            UploadedAt = attachment.UploadedAt
        };
    }
}