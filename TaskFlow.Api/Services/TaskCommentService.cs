
using System.Data;
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.TaskComments;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class TaskCommentService : ITaskCommentService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public TaskCommentService(
        AppDbContext db,
        ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // GET ALL COMMENTS
    public async Task<List<TaskCommentResponseDto>>
        GetAllAsync(int taskId)
    {
        await EnsureTaskAccessAsync(taskId);

        return await GetCommentsQuery(taskId)
            .OrderBy(c => c.CreatedAt)
            .ThenBy(c => c.Id)
            .ToListAsync();
    }

    // GET COMMENT BY ID
    public async Task<TaskCommentResponseDto?>
        GetByIdAsync(int taskId, int id)
    {
        await EnsureTaskAccessAsync(taskId);

        return await GetCommentsQuery(taskId)
            .FirstOrDefaultAsync(c => c.Id == id);
    }

    // CREATE COMMENT
    public async Task<TaskCommentResponseDto>
        CreateAsync(
            int taskId,
            CreateTaskCommentRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureTaskAccessAsync(taskId);

        var content = ValidateContent(dto.Content);

        var comment = new TaskComment
        {
            Content = content,
            WorkTaskId = taskId,
            UserId = _currentUser.UserId,
            CreatedAt = DateTime.UtcNow
        };

        _db.TaskComments.Add(comment);

        await _db.SaveChangesAsync();

        var response = await GetCommentsQuery(taskId)
            .FirstAsync(c => c.Id == comment.Id);

        await transaction.CommitAsync();

        return response;
    }

    // UPDATE COMMENT
    public async Task<bool> UpdateAsync(
        int taskId,
        int id,
        UpdateTaskCommentRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureTaskAccessAsync(taskId);

        var comment = await GetCommentAsync(taskId, id);

        if (comment.UserId != _currentUser.UserId)
        {
            throw new UnauthorizedAccessException(
                "You can only edit your own comments.");
        }

        comment.Content = ValidateContent(dto.Content);
        comment.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }

    // DELETE COMMENT
    public async Task<bool> DeleteAsync(
        int taskId,
        int id)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        var projectId =
            await EnsureTaskAccessAsync(taskId);

        var comment = await GetCommentAsync(taskId, id);

        var isOwner =
            comment.UserId == _currentUser.UserId;

        var canManage =
            await CanManageProjectAsync(projectId);

        if (!isOwner && !canManage)
        {
            throw new UnauthorizedAccessException(
                "You are not allowed to delete this comment.");
        }

        _db.TaskComments.Remove(comment);

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }

    // ENSURE TASK ACCESS
    private async Task<int> EnsureTaskAccessAsync(
        int taskId)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u =>
                u.Id == _currentUser.UserId &&
                u.CompanyId == _currentUser.CompanyId &&
                u.IsActive);

        if (user is null)
        {
            throw new UnauthorizedAccessException(
                "User account is unavailable.");
        }

        var task = await _db.WorkTasks
            .AsNoTracking()
            .Where(t =>
                t.Id == taskId &&
                t.Project.CompanyId ==
                    _currentUser.CompanyId)
            .Select(t => new
            {
                t.Id,
                t.ProjectId
            })
            .FirstOrDefaultAsync();

        if (task is null)
        {
            throw new KeyNotFoundException(
                "Task not found.");
        }

        if (user.Role == UserRole.Admin)
            return task.ProjectId;

        var isMember = await _db.ProjectMembers
            .AnyAsync(pm =>
                pm.ProjectId == task.ProjectId &&
                pm.UserId == user.Id);

        if (!isMember)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        return task.ProjectId;
    }

    // CHECK PROJECT MANAGEMENT PERMISSION
    private async Task<bool> CanManageProjectAsync(
        int projectId)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u =>
                u.Id == _currentUser.UserId &&
                u.CompanyId == _currentUser.CompanyId &&
                u.IsActive);

        if (user is null)
            return false;

        if (user.Role == UserRole.Admin)
            return true;

        if (user.Role != UserRole.Manager)
            return false;

        return await _db.ProjectMembers.AnyAsync(pm =>
            pm.ProjectId == projectId &&
            pm.Project.CompanyId ==
                _currentUser.CompanyId &&
            pm.UserId == user.Id &&
            pm.Role == ProjectMemberRole.ProjectManager);
    }

    // GET COMMENT ENTITY
    private async Task<TaskComment> GetCommentAsync(
        int taskId,
        int id)
    {
        var comment = await _db.TaskComments
            .FirstOrDefaultAsync(c =>
                c.Id == id &&
                c.WorkTaskId == taskId &&
                c.WorkTask.Project.CompanyId ==
                    _currentUser.CompanyId);

        if (comment is null)
        {
            throw new KeyNotFoundException(
                "Comment not found.");
        }

        return comment;
    }

    // VALIDATE CONTENT
    private static string ValidateContent(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
        {
            throw new ArgumentException(
                "Comment content is required.");
        }

        content = content.Trim();

        if (content.Length > 2000)
        {
            throw new ArgumentException(
                "Comment cannot exceed 2000 characters.");
        }

        return content;
    }

    // RESPONSE QUERY
    private IQueryable<TaskCommentResponseDto>
        GetCommentsQuery(int taskId)
    {
        return _db.TaskComments
            .AsNoTracking()
            .Where(c =>
                c.WorkTaskId == taskId &&
                c.WorkTask.Project.CompanyId ==
                    _currentUser.CompanyId)
            .Select(c => new TaskCommentResponseDto
            {
                Id = c.Id,
                Content = c.Content,
                WorkTaskId = c.WorkTaskId,
                UserId = c.UserId,
                UserName =
                    c.User.FirstName + " " +
                    c.User.LastName,
                UserRole = c.User.Role.ToString(),
                CreatedAt = c.CreatedAt,
                UpdatedAt = c.UpdatedAt
            });
    }
}
