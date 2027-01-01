using System.Data;
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.Projects;
using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.Helpers;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class ProjectService : IProjectService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly IFileStorageService _fileStorage;

    public ProjectService(
        AppDbContext db,
        ICurrentUserService currentUser,
        IFileStorageService fileStorage)
    {
        _db = db;
        _currentUser = currentUser;
        _fileStorage = fileStorage;
    }

    // CREATE PROJECT
    public async Task<ProjectResponseDto> CreateAsync(
        CreateProjectRequestDto dto)
    {
        if (_currentUser.Role != "Admin")
            throw new UnauthorizedAccessException(
                "Only Admin can create projects.");

        ValidateProject(
            dto.Name,
            dto.Description,
            dto.StartDate,
            dto.DueDate);

        var project = new Project
        {
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim(),
            StartDate = dto.StartDate,
            DueDate = dto.DueDate,
            CompanyId = _currentUser.CompanyId,
            CreatedByUserId = _currentUser.UserId,
            Status = ProjectStatus.Planned,
            CreatedAt = DateTime.UtcNow
        };

        _db.Projects.Add(project);

        var projectMember = new ProjectMember
        {
            Project = project,
            UserId = _currentUser.UserId,
            Role = ProjectMemberRole.ProjectManager,
            JoinedAt = DateTime.UtcNow
        };

        _db.ProjectMembers.Add(projectMember);

        await _db.SaveChangesAsync();

        return await GetProjectResponseAsync(project.Id)
            ?? throw new InvalidOperationException(
                "Project was created but could not be retrieved.");
    }

    // GET ALL PROJECTS
    public async Task<PagedResponseDto<ProjectResponseDto>> GetAllAsync(
        ProjectFilterRequestDto request,
        CancellationToken cancellationToken = default)
    {
        // Company Isolation
        var query =
            from p in _db.Projects.AsNoTracking()
            where p.CompanyId == _currentUser.CompanyId
            select p;

        // Project Membership Permissions
        if (_currentUser.Role != "Admin")
        {
            var memberProjects =
                from pm in _db.ProjectMembers
                where pm.UserId == _currentUser.UserId
                select pm.ProjectId;

            query =
                from p in query
                where memberProjects.Contains(p.Id)
                select p;
        }

        // Search
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();

            query =
                from p in query
                where p.Name.Contains(search) ||
                      (p.Description != null &&
                       p.Description.Contains(search))
                select p;
        }

        // Filter By Status
        if (request.Status.HasValue)
        {
            if (!Enum.IsDefined(
                typeof(ProjectStatus),
                request.Status.Value))
            {
                throw new ArgumentException(
                    "Invalid project status.");
            }

            query =
                from p in query
                where p.Status == request.Status.Value
                select p;
        }

        // Filter By Created User
        if (request.CreatedByUserId.HasValue)
        {
            query =
                from p in query
                where p.CreatedByUserId ==
                      request.CreatedByUserId.Value
                select p;
        }

        // Filter By Overdue State
        if (request.IsOverdue.HasValue)
        {
            var now = DateTime.UtcNow;
            var isOverdue = request.IsOverdue.Value;

            query =
                from p in query
                where (p.DueDate < now &&
                       p.Status != ProjectStatus.Completed &&
                       p.Status != ProjectStatus.Cancelled)
                       == isOverdue
                select p;
        }

        // Validate Start Date Range
        if (request.StartDateFrom.HasValue &&
            request.StartDateTo.HasValue &&
            request.StartDateFrom.Value >
            request.StartDateTo.Value)
        {
            throw new ArgumentException(
                "StartDateFrom cannot be after StartDateTo.");
        }

        // Validate Due Date Range
        if (request.DueDateFrom.HasValue &&
            request.DueDateTo.HasValue &&
            request.DueDateFrom.Value >
            request.DueDateTo.Value)
        {
            throw new ArgumentException(
                "DueDateFrom cannot be after DueDateTo.");
        }

        // Filter By Start Date From
        if (request.StartDateFrom.HasValue)
        {
            var fromDate = request.StartDateFrom.Value;

            query =
                from p in query
                where p.StartDate >= fromDate
                select p;
        }

        // Filter By Start Date To
        if (request.StartDateTo.HasValue)
        {
            var toDate = request.StartDateTo.Value;

            query =
                from p in query
                where p.StartDate <= toDate
                select p;
        }

        // Filter By Due Date From
        if (request.DueDateFrom.HasValue)
        {
            var fromDate = request.DueDateFrom.Value;

            query =
                from p in query
                where p.DueDate >= fromDate
                select p;
        }

        // Filter By Due Date To
        if (request.DueDateTo.HasValue)
        {
            var toDate = request.DueDateTo.Value;

            query =
                from p in query
                where p.DueDate <= toDate
                select p;
        }

        // Sorting
        var sortBy = request.SortBy?
            .Trim()
            .ToLowerInvariant();

        var descending = request.SortDescending;

        query = sortBy switch
        {
            "id" => descending
                ? (from p in query
                   orderby p.Id descending
                   select p)
                : (from p in query
                   orderby p.Id ascending
                   select p),

            "name" => descending
                ? (from p in query
                   orderby p.Name descending, p.Id ascending
                   select p)
                : (from p in query
                   orderby p.Name ascending, p.Id ascending
                   select p),

            "status" => descending
                ? (from p in query
                   orderby p.Status descending, p.Id ascending
                   select p)
                : (from p in query
                   orderby p.Status ascending, p.Id ascending
                   select p),

            "startdate" => descending
                ? (from p in query
                   orderby p.StartDate descending, p.Id ascending
                   select p)
                : (from p in query
                   orderby p.StartDate ascending, p.Id ascending
                   select p),

            "duedate" => descending
                ? (from p in query
                   orderby p.DueDate descending, p.Id ascending
                   select p)
                : (from p in query
                   orderby p.DueDate ascending, p.Id ascending
                   select p),

            "createdbyuserid" => descending
                ? (from p in query
                   orderby p.CreatedByUserId descending,
                           p.Id ascending
                   select p)
                : (from p in query
                   orderby p.CreatedByUserId ascending,
                           p.Id ascending
                   select p),

            "updatedat" => descending
                ? (from p in query
                   orderby p.UpdatedAt descending, p.Id ascending
                   select p)
                : (from p in query
                   orderby p.UpdatedAt ascending, p.Id ascending
                   select p),

            "createdat" or null or "" => descending
                ? (from p in query
                   orderby p.CreatedAt descending, p.Id ascending
                   select p)
                : (from p in query
                   orderby p.CreatedAt ascending, p.Id ascending
                   select p),

            _ => throw new ArgumentException(
                "Invalid project sort field.")
        };

        // Projection
        var resultQuery =
            from p in query
            select new
            {
                p.Id,
                p.Name,
                p.Description,
                p.StartDate,
                p.DueDate,
                p.Status,
                p.CreatedByUserId,

                CreatedByUserName =
                    p.CreatedByUser.FirstName + " " +
                    p.CreatedByUser.LastName,

                p.CreatedAt
            };

        // Pagination
        var page = await resultQuery.ToPagedResponseAsync(
            request,
            cancellationToken);

        // Mapping
        var items =
            from p in page.Items
            select new ProjectResponseDto
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                StartDate = p.StartDate,
                DueDate = p.DueDate,
                Status = p.Status.ToString(),
                CreatedByUserId = p.CreatedByUserId,
                CreatedByUserName = p.CreatedByUserName,
                CreatedAt = p.CreatedAt
            };

        return new PagedResponseDto<ProjectResponseDto>
        {
            Items = items.ToList(),
            PageNumber = page.PageNumber,
            PageSize = page.PageSize,
            TotalCount = page.TotalCount
        };
    }

    // GET PROJECT BY ID
    public async Task<ProjectResponseDto?> GetByIdAsync(int id)
    {
        var query = _db.Projects
            .AsNoTracking()
            .Where(p =>
                p.Id == id &&
                p.CompanyId == _currentUser.CompanyId);

        if (_currentUser.Role != "Admin")
        {
            query = query.Where(p =>
                _db.ProjectMembers.Any(pm =>
                    pm.ProjectId == p.Id &&
                    pm.UserId == _currentUser.UserId));
        }

        return await query
            .Select(p => new ProjectResponseDto
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                StartDate = p.StartDate,
                DueDate = p.DueDate,
                Status = p.Status.ToString(),
                CreatedByUserId = p.CreatedByUserId,
                CreatedByUserName =
                    p.CreatedByUser.FirstName + " " +
                    p.CreatedByUser.LastName,
                CreatedAt = p.CreatedAt
            })
            .FirstOrDefaultAsync();
    }

    // UPDATE PROJECT
    public async Task<bool> UpdateAsync(
        int id,
        UpdateProjectRequestDto dto)
    {
        var project = await _db.Projects
            .FirstOrDefaultAsync(p =>
                p.Id == id &&
                p.CompanyId == _currentUser.CompanyId);

        if (project is null)
            throw new KeyNotFoundException(
                "Project not found.");

        if (_currentUser.Role != "Admin" &&
            _currentUser.Role != "Manager")
        {
            throw new UnauthorizedAccessException(
                "You are not allowed to update projects.");
        }

        if (_currentUser.Role == "Manager")
        {
            var isProjectManager =
                await IsProjectManagerAsync(id);

            if (!isProjectManager)
            {
                throw new UnauthorizedAccessException(
                    "Only the Project Manager can update this project.");
            }
        }

        ValidateProject(
            dto.Name,
            dto.Description,
            dto.StartDate,
            dto.DueDate);

        if (!Enum.IsDefined(typeof(ProjectStatus), dto.Status))
        {
            throw new ArgumentException(
                "Invalid project status.");
        }

        project.Name = dto.Name.Trim();
        project.Description = dto.Description?.Trim();
        project.StartDate = dto.StartDate;
        project.DueDate = dto.DueDate;
        project.Status = dto.Status;
        project.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return true;
    }

    // DELETE PROJECT
    public async Task<bool> DeleteAsync(int id)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        var project = await _db.Projects
            .FirstOrDefaultAsync(p =>
                p.Id == id &&
                p.CompanyId == _currentUser.CompanyId);

        if (project is null)
            throw new KeyNotFoundException(
                "Project not found.");

        if (_currentUser.Role != "Admin")
        {
            throw new UnauthorizedAccessException(
                "Only Admin can delete projects.");
        }

        // Get all attachment file names before cascade delete
        var storedFileNames = await _db.TaskAttachments
            .Where(a =>
                a.WorkTask.ProjectId == project.Id)
            .Select(a => a.StoredFileName)
            .ToListAsync();

        // Delete project and related database records
        _db.Projects.Remove(project);

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        // Delete physical files after successful database commit
        foreach (var storedFileName in storedFileNames)
        {
            _fileStorage.TryDeleteFile(storedFileName);
        }

        return true;
    }

    // HELPER: CHECK PROJECT MANAGER
    private async Task<bool> IsProjectManagerAsync(int projectId)
    {
        return await _db.ProjectMembers.AnyAsync(pm =>
            pm.ProjectId == projectId &&
            pm.UserId == _currentUser.UserId &&
            pm.Role == ProjectMemberRole.ProjectManager);
    }

    // HELPER: VALIDATE PROJECT
    private static void ValidateProject(
        string name,
        string? description,
        DateTime startDate,
        DateTime dueDate)
    {
        if (string.IsNullOrWhiteSpace(name) ||
            name.Trim().Length < 3 ||
            name.Trim().Length > 150)
        {
            throw new ArgumentException(
                "Project name must be between 3 and 150 characters.");
        }

        if (description?.Length > 1000)
        {
            throw new ArgumentException(
                "Description cannot exceed 1000 characters.");
        }

        if (startDate == DateTime.MinValue ||
            dueDate == DateTime.MinValue ||
            dueDate < startDate)
        {
            throw new ArgumentException(
                "Invalid project dates.");
        }
    }

    // HELPER: GET PROJECT RESPONSE
    private async Task<ProjectResponseDto?> GetProjectResponseAsync(
        int id)
    {
        return await _db.Projects
            .AsNoTracking()
            .Where(p =>
                p.Id == id &&
                p.CompanyId == _currentUser.CompanyId)
            .Select(p => new ProjectResponseDto
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                StartDate = p.StartDate,
                DueDate = p.DueDate,
                Status = p.Status.ToString(),
                CreatedByUserId = p.CreatedByUserId,
                CreatedByUserName =
                    p.CreatedByUser.FirstName + " " +
                    p.CreatedByUser.LastName,
                CreatedAt = p.CreatedAt
            })
            .FirstOrDefaultAsync();
    }
}