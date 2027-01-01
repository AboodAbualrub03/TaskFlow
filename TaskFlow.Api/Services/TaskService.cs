using System.Data;
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.Tasks;
using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.Helpers;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class TaskService : ITaskService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly IFileStorageService _fileStorage;

    public TaskService(
        AppDbContext db,
        ICurrentUserService currentUser,
        IFileStorageService fileStorage)
    {
        _db = db;
        _currentUser = currentUser;
        _fileStorage = fileStorage;
    }

    // CREATE TASK
    public async Task<TaskResponseDto> CreateAsync(
        CreateTaskRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        ValidateTitle(dto.Title);

        if (dto.Description?.Length > 2000)
            throw new ArgumentException(
                "Description cannot exceed 2000 characters.");

        if (!Enum.IsDefined(typeof(TaskPriority), dto.Priority))
            throw new ArgumentException("Invalid task priority.");

        var project = await _db.Projects
            .FirstOrDefaultAsync(p =>
                p.Id == dto.ProjectId &&
                p.CompanyId == _currentUser.CompanyId);

        if (project is null)
            throw new KeyNotFoundException("Project not found.");

        // Only Admin or Project Manager can create tasks
        if (_currentUser.Role != "Admin")
        {
            if (_currentUser.Role != "Manager" ||
                !await IsProjectManagerAsync(project.Id))
            {
                throw new UnauthorizedAccessException(
                    "You are not allowed to create tasks in this project.");
            }
        }

        await ValidateAssignedUserAsync(
            project.Id,
            dto.AssignedToUserId);

        var task = new WorkTask
        {
            Title = dto.Title.Trim(),
            Description = dto.Description?.Trim(),
            ProjectId = project.Id,
            AssignedToUserId = dto.AssignedToUserId,
            CreatedByUserId = _currentUser.UserId,
            Status = WorkTaskStatus.Todo,
            Priority = dto.Priority,
            DueDate = dto.DueDate,
            CreatedAt = DateTime.UtcNow
        };

        _db.WorkTasks.Add(task);

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return await GetTaskResponseAsync(task.Id)
            ?? throw new InvalidOperationException(
                "Task was created but could not be retrieved.");
    }

    // GET ALL TASKS
    public async Task<PagedResponseDto<TaskResponseDto>> GetAllAsync(
        TaskFilterRequestDto request,
        CancellationToken cancellationToken = default)
    {
        // Company isolation
        var query =
            from t in _db.WorkTasks.AsNoTracking()
            where t.Project.CompanyId == _currentUser.CompanyId
            select t;

        // Preserve existing project membership permissions
        if (_currentUser.Role != "Admin")
        {
            var memberProjects =
                from pm in _db.ProjectMembers
                where pm.UserId == _currentUser.UserId
                select pm.ProjectId;

            query =
                from t in query
                where memberProjects.Contains(t.ProjectId)
                select t;
        }

        // Search
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            query =
                from t in query
                where t.Title.Contains(search) ||
                      (t.Description != null && t.Description.Contains(search))
                select t;
        }

        // Filter by project
        if (request.ProjectId.HasValue)
        {
            query =
                from t in query
                where t.ProjectId == request.ProjectId.Value
                select t;
        }

        // Filter by status
        if (request.Status.HasValue)
        {
            if (!Enum.IsDefined(typeof(WorkTaskStatus), request.Status.Value))
                throw new ArgumentException("Invalid task status.");

            query =
                from t in query
                where t.Status == request.Status.Value
                select t;
        }

        // Filter by priority
        if (request.Priority.HasValue)
        {
            if (!Enum.IsDefined(typeof(TaskPriority), request.Priority.Value))
                throw new ArgumentException("Invalid task priority.");

            query =
                from t in query
                where t.Priority == request.Priority.Value
                select t;
        }

        // Filter by assigned user
        if (request.AssignedToUserId.HasValue)
        {
            query =
                from t in query
                where t.AssignedToUserId == request.AssignedToUserId.Value
                select t;
        }

        // Filter by assignment state
        if (request.IsAssigned.HasValue)
        {
            var isAssigned = request.IsAssigned.Value;
            query =
                from t in query
                where t.AssignedToUserId.HasValue == isAssigned
                select t;
        }

        // Filter by overdue state (UTC)
        if (request.IsOverdue.HasValue)
        {
            var now = DateTime.UtcNow;
            var isOverdue = request.IsOverdue.Value;
            query =
                from t in query
                where (t.DueDate.HasValue && t.DueDate.Value < now &&
                       t.Status != WorkTaskStatus.Completed) == isOverdue
                select t;
        }

        // Validate due date range
        if (request.DueDateFrom.HasValue && request.DueDateTo.HasValue &&
            request.DueDateFrom.Value > request.DueDateTo.Value)
        {
            throw new ArgumentException("DueDateFrom cannot be after DueDateTo.");
        }

        // Inclusive timestamp boundaries
        if (request.DueDateFrom.HasValue)
        {
            var fromDate = request.DueDateFrom.Value;
            query =
                from t in query
                where t.DueDate.HasValue && t.DueDate.Value >= fromDate
                select t;
        }

        if (request.DueDateTo.HasValue)
        {
            var toDate = request.DueDateTo.Value;
            query =
                from t in query
                where t.DueDate.HasValue && t.DueDate.Value <= toDate
                select t;
        }

        // Sorting (stable secondary order by Id)
        var sortBy = request.SortBy?.Trim().ToLowerInvariant();
        var descending = request.SortDescending;

        query = sortBy switch
        {
            "id" => descending
                ? (from t in query
                   orderby t.Id descending
                   select t)
                : (from t in query
                   orderby t.Id ascending
                   select t),

            "title" => descending
                ? (from t in query
                   orderby t.Title descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.Title ascending, t.Id ascending
                   select t),

            "status" => descending
                ? (from t in query
                   orderby t.Status descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.Status ascending, t.Id ascending
                   select t),

            "priority" => descending
                ? (from t in query
                   orderby t.Priority descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.Priority ascending, t.Id ascending
                   select t),

            "duedate" => descending
                ? (from t in query
                   orderby t.DueDate descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.DueDate ascending, t.Id ascending
                   select t),

            "projectid" => descending
                ? (from t in query
                   orderby t.ProjectId descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.ProjectId ascending, t.Id ascending
                   select t),

            "assignedtouserid" => descending
                ? (from t in query
                   orderby t.AssignedToUserId descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.AssignedToUserId ascending, t.Id ascending
                   select t),

            "updatedat" => descending
                ? (from t in query
                   orderby t.UpdatedAt descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.UpdatedAt ascending, t.Id ascending
                   select t),

            "completedat" => descending
                ? (from t in query
                   orderby t.CompletedAt descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.CompletedAt ascending, t.Id ascending
                   select t),

            "createdat" or null or "" => descending
                ? (from t in query
                   orderby t.CreatedAt descending, t.Id ascending
                   select t)
                : (from t in query
                   orderby t.CreatedAt ascending, t.Id ascending
                   select t),

            _ => throw new ArgumentException("Invalid task sort field.")
        };

        // Projection: select only required fields before pagination
        var resultQuery =
            from t in query
            select new
            {
                t.Id,
                t.Title,
                t.Description,
                t.Status,
                t.Priority,
                t.DueDate,
                t.ProjectId,
                ProjectName = t.Project.Name,
                t.AssignedToUserId,
                AssignedToUserName = t.AssignedToUser != null
                    ? t.AssignedToUser.FirstName + " " + t.AssignedToUser.LastName
                    : null,
                t.CreatedByUserId,
                CreatedByUserName = t.CreatedByUser.FirstName + " " +
                                    t.CreatedByUser.LastName,
                t.CreatedAt,
                t.UpdatedAt,
                t.CompletedAt
            };

        // Pagination
        var page = await resultQuery.ToPagedResponseAsync(request, cancellationToken);

        // Map only the current page; convert enums after SQL execution
        var items =
            from t in page.Items
            select new TaskResponseDto
            {
                Id = t.Id,
                Title = t.Title,
                Description = t.Description,
                Status = t.Status.ToString(),
                Priority = t.Priority.ToString(),
                DueDate = t.DueDate,
                ProjectId = t.ProjectId,
                ProjectName = t.ProjectName,
                AssignedToUserId = t.AssignedToUserId,
                AssignedToUserName = t.AssignedToUserName,
                CreatedByUserId = t.CreatedByUserId,
                CreatedByUserName = t.CreatedByUserName,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                CompletedAt = t.CompletedAt
            };

        return new PagedResponseDto<TaskResponseDto>
        {
            Items = items.ToList(),
            PageNumber = page.PageNumber,
            PageSize = page.PageSize,
            TotalCount = page.TotalCount
        };
    }

    // GET TASK BY ID
    public async Task<TaskResponseDto?> GetByIdAsync(int id)
    {
        var query = _db.WorkTasks
            .AsNoTracking()
            .Where(t =>
                t.Id == id &&
                t.Project.CompanyId == _currentUser.CompanyId);

        if (_currentUser.Role != "Admin")
        {
            query = query.Where(t =>
                _db.ProjectMembers.Any(pm =>
                    pm.ProjectId == t.ProjectId &&
                    pm.UserId == _currentUser.UserId));
        }

        return await query
            .Select(t => new TaskResponseDto
            {
                Id = t.Id,
                Title = t.Title,
                Description = t.Description,
                Status = t.Status.ToString(),
                Priority = t.Priority.ToString(),
                DueDate = t.DueDate,

                ProjectId = t.ProjectId,
                ProjectName = t.Project.Name,

                AssignedToUserId = t.AssignedToUserId,
                AssignedToUserName =
                    t.AssignedToUser != null
                        ? t.AssignedToUser.FirstName + " " +
                          t.AssignedToUser.LastName
                        : null,

                CreatedByUserId = t.CreatedByUserId,
                CreatedByUserName =
                    t.CreatedByUser.FirstName + " " +
                    t.CreatedByUser.LastName,

                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                CompletedAt = t.CompletedAt
            })
            .FirstOrDefaultAsync();
    }

    // UPDATE TASK
    public async Task<bool> UpdateAsync(
        int id,
        UpdateTaskRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        var task = await _db.WorkTasks
            .FirstOrDefaultAsync(t =>
                t.Id == id &&
                t.Project.CompanyId == _currentUser.CompanyId);

        if (task is null)
            throw new KeyNotFoundException("Task not found.");

        await EnsureProjectManagementPermissionAsync(
            task.ProjectId);

        ValidateTitle(dto.Title);

        if (dto.Description?.Length > 2000)
            throw new ArgumentException(
                "Description cannot exceed 2000 characters.");

        if (!Enum.IsDefined(typeof(TaskPriority), dto.Priority))
            throw new ArgumentException("Invalid task priority.");

        if (!Enum.IsDefined(typeof(WorkTaskStatus), dto.Status))
            throw new ArgumentException("Invalid task status.");

        if (dto.Status != task.Status)
            throw new ArgumentException(
                "Use the task status endpoint to change status.");

        if (task.Status == WorkTaskStatus.Completed ||
            task.Status == WorkTaskStatus.InReview)
            throw new ArgumentException(
                "Return or reopen the task before editing it.");

        if (task.Status == WorkTaskStatus.InProgress &&
            !dto.AssignedToUserId.HasValue)
            throw new ArgumentException(
                "An in-progress task must remain assigned.");

        await ValidateAssignedUserAsync(
            task.ProjectId,
            dto.AssignedToUserId);

        task.Title = dto.Title.Trim();
        task.Description = dto.Description?.Trim();
        task.Priority = dto.Priority;
        task.DueDate = dto.DueDate;
        task.AssignedToUserId = dto.AssignedToUserId;
        task.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }

    // UPDATE TASK STATUS
    public async Task<bool> UpdateStatusAsync(
        int id,
        UpdateTaskStatusRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        if (!dto.Status.HasValue ||
            !Enum.IsDefined(typeof(WorkTaskStatus), dto.Status.Value))
            throw new ArgumentException("Invalid task status.");

        var task = await _db.WorkTasks.FirstOrDefaultAsync(t =>
            t.Id == id &&
            t.Project.CompanyId == _currentUser.CompanyId);

        if (task is null)
            throw new KeyNotFoundException("Task not found.");

        var currentUser = await _db.Users.AsNoTracking()
            .FirstOrDefaultAsync(u =>
                u.Id == _currentUser.UserId &&
                u.CompanyId == _currentUser.CompanyId && u.IsActive);

        if (currentUser is null)
            throw new UnauthorizedAccessException("User account is unavailable.");

        var isProjectMember = await _db.ProjectMembers.AnyAsync(pm =>
            pm.ProjectId == task.ProjectId && pm.UserId == currentUser.Id);

        var canManage = currentUser.Role == UserRole.Admin ||
            (currentUser.Role == UserRole.Manager &&
             await IsProjectManagerAsync(task.ProjectId));

        var isAssignedUser = isProjectMember &&
            task.AssignedToUserId == currentUser.Id;

        if (!canManage && !isAssignedUser)
            throw new UnauthorizedAccessException(
                "You are not allowed to update this task status.");

        var newStatus = dto.Status.Value;

        if (task.Status == newStatus)
        {
            await transaction.CommitAsync();
            return true;
        }

        EnsureValidStatusTransition(task.Status, newStatus, canManage);

        if (newStatus == WorkTaskStatus.InProgress ||
            newStatus == WorkTaskStatus.InReview)
        {
            if (!task.AssignedToUserId.HasValue)
                throw new ArgumentException(
                    "Task must be assigned to an active project member.");

            await ValidateAssignedUserAsync(task.ProjectId, task.AssignedToUserId);
        }

        var now = DateTime.UtcNow;
        task.Status = newStatus;
        task.UpdatedAt = now;
        task.CompletedAt = newStatus == WorkTaskStatus.Completed ? now : null;

        await _db.SaveChangesAsync();
        await transaction.CommitAsync();
        return true;
    }

    // HELPER: VALIDATE STATUS TRANSITION
    private static void EnsureValidStatusTransition(
        WorkTaskStatus currentStatus,
        WorkTaskStatus newStatus,
        bool canManage)
    {
        var isValidTransition = (currentStatus, newStatus) switch
        {
            (WorkTaskStatus.Todo, WorkTaskStatus.InProgress) => true,
            (WorkTaskStatus.InProgress, WorkTaskStatus.InReview) => true,
            (WorkTaskStatus.InReview, WorkTaskStatus.Completed) => true,
            (WorkTaskStatus.InReview, WorkTaskStatus.InProgress) => true,
            (WorkTaskStatus.Completed, WorkTaskStatus.InProgress) => true,
            _ => false
        };

        if (!isValidTransition)
            throw new ArgumentException(
                $"Invalid status transition from {currentStatus} to {newStatus}.");

        if ((currentStatus == WorkTaskStatus.InReview ||
             currentStatus == WorkTaskStatus.Completed) && !canManage)
            throw new UnauthorizedAccessException(
                "Only authorized project management can approve, return or reopen tasks.");
    }

    // DELETE TASK
    public async Task<bool> DeleteAsync(int id)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        var task = await _db.WorkTasks
            .FirstOrDefaultAsync(t =>
                t.Id == id &&
                t.Project.CompanyId == _currentUser.CompanyId);

        if (task is null)
            throw new KeyNotFoundException("Task not found.");

        await EnsureProjectManagementPermissionAsync(
            task.ProjectId);

        var storedFileNames = await _db.TaskAttachments
            .Where(a => a.WorkTaskId == task.Id)
            .Select(a => a.StoredFileName)
            .ToListAsync();

        _db.WorkTasks.Remove(task);

        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        foreach (var storedFileName in storedFileNames)
        {
            _fileStorage.TryDeleteFile(storedFileName);
        }

        return true;
    }

    // HELPER: CHECK PROJECT MANAGER
    private async Task<bool> IsProjectManagerAsync(
        int projectId)
    {
        return await _db.ProjectMembers.AnyAsync(pm =>
            pm.ProjectId == projectId &&
            pm.UserId == _currentUser.UserId &&
            pm.Role == ProjectMemberRole.ProjectManager);
    }

    // HELPER: CHECK MANAGEMENT PERMISSION
    private async Task EnsureProjectManagementPermissionAsync(
        int projectId)
    {
        if (_currentUser.Role == "Admin")
            return;

        if (_currentUser.Role != "Manager" ||
            !await IsProjectManagerAsync(projectId))
        {
            throw new UnauthorizedAccessException(
                "You are not allowed to manage tasks in this project.");
        }
    }

    // HELPER: VALIDATE ASSIGNED USER
    private async Task ValidateAssignedUserAsync(
        int projectId,
        int? assignedUserId)
    {
        if (!assignedUserId.HasValue)
            return;

        var isValidMember = await _db.ProjectMembers
            .AnyAsync(pm =>
                pm.ProjectId == projectId &&
                pm.UserId == assignedUserId.Value &&
                pm.User.CompanyId == _currentUser.CompanyId &&
                pm.User.IsActive);

        if (!isValidMember)
        {
            throw new ArgumentException(
                "Assigned user must be an active member of this project.");
        }
    }

    // HELPER: VALIDATE TITLE
    private static void ValidateTitle(string title)
    {
        if (string.IsNullOrWhiteSpace(title) ||
            title.Trim().Length < 3 ||
            title.Trim().Length > 200)
        {
            throw new ArgumentException(
                "Task title must be between 3 and 200 characters.");
        }
    }

    // HELPER: GET TASK RESPONSE
    private async Task<TaskResponseDto?> GetTaskResponseAsync(
        int id)
    {
        return await _db.WorkTasks
            .AsNoTracking()
            .Where(t =>
                t.Id == id &&
                t.Project.CompanyId == _currentUser.CompanyId)
            .Select(t => new TaskResponseDto
            {
                Id = t.Id,
                Title = t.Title,
                Description = t.Description,
                Status = t.Status.ToString(),
                Priority = t.Priority.ToString(),
                DueDate = t.DueDate,

                ProjectId = t.ProjectId,
                ProjectName = t.Project.Name,

                AssignedToUserId = t.AssignedToUserId,
                AssignedToUserName =
                    t.AssignedToUser != null
                        ? t.AssignedToUser.FirstName + " " +
                          t.AssignedToUser.LastName
                        : null,

                CreatedByUserId = t.CreatedByUserId,
                CreatedByUserName =
                    t.CreatedByUser.FirstName + " " +
                    t.CreatedByUser.LastName,

                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                CompletedAt = t.CompletedAt
            })
            .FirstOrDefaultAsync();
    }
}
