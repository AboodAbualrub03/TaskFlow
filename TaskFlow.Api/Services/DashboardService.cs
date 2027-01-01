
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.Dashboard;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class DashboardService : IDashboardService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public DashboardService(
        AppDbContext db,
        ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // GET DASHBOARD
    public async Task<DashboardResponseDto> GetDashboardAsync()
    {
        var userId = _currentUser.UserId;
        var companyId = _currentUser.CompanyId;

        var now = DateTime.UtcNow;
        var today = now.Date;
        var tomorrow = today.AddDays(1);

        var daysSinceMonday =
            ((int)today.DayOfWeek + 6) % 7;

        var weekStart =
            today.AddDays(-daysSinceMonday);

        var weekEnd = weekStart.AddDays(7);

        // Validate current user
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u =>
                u.Id == userId &&
                u.CompanyId == companyId &&
                u.IsActive);

        if (user is null)
        {
            throw new UnauthorizedAccessException(
                "User account is unavailable.");
        }

        if (user.Role.ToString() != _currentUser.Role)
        {
            throw new UnauthorizedAccessException(
                "User role has changed. Please login again.");
        }

        // Company projects
        var companyProjects = _db.Projects
            .AsNoTracking()
            .Where(p => p.CompanyId == companyId);

        // Company tasks
        var companyTasks = _db.WorkTasks
            .AsNoTracking()
            .Where(t =>
                t.Project.CompanyId == companyId);

        // Projects where the current user is a member
        var memberProjects = companyProjects
            .Where(p =>
                _db.ProjectMembers.Any(pm =>
                    pm.ProjectId == p.Id &&
                    pm.UserId == userId));

        // Personal tasks
        var myTasks = companyTasks
            .Where(t =>
                t.AssignedToUserId == userId);

        if (user.Role != UserRole.Admin)
        {
            myTasks = myTasks.Where(t =>
                memberProjects.Any(p =>
                    p.Id == t.ProjectId));
        }

        // Main dashboard response
        var response = new DashboardResponseDto
        {
            UserId = user.Id,
            CompanyId = user.CompanyId,
            UserName = user.FirstName + " " + user.LastName,
            Role = user.Role.ToString(),
            GeneratedAt = now
        };

        // ADMIN DASHBOARD
        if (user.Role == UserRole.Admin)
        {
            response.ProjectStatistics =
                await GetProjectStatisticsAsync(
                    companyProjects, now);

            response.TaskStatistics =
                await GetTaskStatisticsAsync(
                    companyTasks,
                    now,
                    today,
                    tomorrow,
                    weekStart,
                    weekEnd);

            response.UserStatistics =
                await GetUserStatisticsAsync(companyId);

            response.RecentTasks =
                await GetRecentTasksAsync(
                    companyTasks, now);
        }

        // MANAGER DASHBOARD
        else if (user.Role == UserRole.Manager)
        {
            var managedProjects = companyProjects
                .Where(p =>
                    _db.ProjectMembers.Any(pm =>
                        pm.ProjectId == p.Id &&
                        pm.UserId == userId &&
                        pm.Role ==
                            ProjectMemberRole.ProjectManager));

            var managedTasks = companyTasks
                .Where(t =>
                    managedProjects.Any(p =>
                        p.Id == t.ProjectId));

            response.ProjectStatistics =
                await GetProjectStatisticsAsync(
                    managedProjects, now);

            response.TaskStatistics =
                await GetTaskStatisticsAsync(
                    managedTasks,
                    now,
                    today,
                    tomorrow,
                    weekStart,
                    weekEnd);

            response.RecentTasks =
                await GetRecentTasksAsync(
                    managedTasks, now);

            response.UserStatistics = null;
        }

        // EMPLOYEE DASHBOARD
        else if (user.Role == UserRole.Employee)
        {
            response.ProjectStatistics = null;
            response.UserStatistics = null;
        }

        else
        {
            throw new UnauthorizedAccessException(
                "Invalid user role.");
        }

        // PERSONAL STATISTICS FOR ALL ROLES
        response.MyTaskStatistics =
            await GetTaskStatisticsAsync(
                myTasks,
                now,
                today,
                tomorrow,
                weekStart,
                weekEnd);

        response.MyRecentTasks =
            await GetRecentTasksAsync(
                myTasks, now);

        // Employee only sees personal tasks
        if (user.Role == UserRole.Employee)
        {
            response.TaskStatistics =
                response.MyTaskStatistics;

            response.RecentTasks =
                response.MyRecentTasks;
        }

        return response;
    }

    // PROJECT STATISTICS
    private async Task<ProjectStatisticsDto>
        GetProjectStatisticsAsync(
            IQueryable<Project> query,
            DateTime now)
    {
        var statistics = await query
            .GroupBy(p => 1)
            .Select(g => new ProjectStatisticsDto
            {
                TotalProjects = g.Count(),

                PlannedProjects = g.Count(p =>
                    p.Status == ProjectStatus.Planned),

                ActiveProjects = g.Count(p =>
                    p.Status == ProjectStatus.Active),

                OnHoldProjects = g.Count(p =>
                    p.Status == ProjectStatus.OnHold),

                CompletedProjects = g.Count(p =>
                    p.Status == ProjectStatus.Completed),

                CancelledProjects = g.Count(p =>
                    p.Status == ProjectStatus.Cancelled),

                OverdueProjects = g.Count(p =>
                    p.DueDate < now &&
                    p.Status != ProjectStatus.Completed &&
                    p.Status != ProjectStatus.Cancelled)
            })
            .FirstOrDefaultAsync()
            ?? new ProjectStatisticsDto();

        statistics.CompletionRate =
            CalculateCompletionRate(
                statistics.CompletedProjects,
                statistics.TotalProjects);

        return statistics;
    }

    // TASK STATISTICS
    private async Task<TaskStatisticsDto>
        GetTaskStatisticsAsync(
            IQueryable<WorkTask> query,
            DateTime now,
            DateTime today,
            DateTime tomorrow,
            DateTime weekStart,
            DateTime weekEnd)
    {
        var statistics = await query
            .GroupBy(t => 1)
            .Select(g => new TaskStatisticsDto
            {
                TotalTasks = g.Count(),

                // STATUS
                TodoTasks = g.Count(t =>
                    t.Status == WorkTaskStatus.Todo),

                InProgressTasks = g.Count(t =>
                    t.Status == WorkTaskStatus.InProgress),

                InReviewTasks = g.Count(t =>
                    t.Status == WorkTaskStatus.InReview),

                CompletedTasks = g.Count(t =>
                    t.Status == WorkTaskStatus.Completed),

                // ASSIGNMENT
                AssignedTasks = g.Count(t =>
                    t.AssignedToUserId.HasValue),

                UnassignedTasks = g.Count(t =>
                    !t.AssignedToUserId.HasValue),

                // DEADLINES
                OverdueTasks = g.Count(t =>
                    t.DueDate.HasValue &&
                    t.DueDate.Value < now &&
                    t.Status != WorkTaskStatus.Completed),

                DueTodayTasks = g.Count(t =>
                    t.DueDate.HasValue &&
                    t.DueDate.Value >= today &&
                    t.DueDate.Value < tomorrow &&
                    t.Status != WorkTaskStatus.Completed),

                DueThisWeekTasks = g.Count(t =>
                    t.DueDate.HasValue &&
                    t.DueDate.Value >= weekStart &&
                    t.DueDate.Value < weekEnd &&
                    t.Status != WorkTaskStatus.Completed),

                // PRIORITY
                LowPriorityTasks = g.Count(t =>
                    t.Priority == TaskPriority.Low),

                MediumPriorityTasks = g.Count(t =>
                    t.Priority == TaskPriority.Medium),

                HighPriorityTasks = g.Count(t =>
                    t.Priority == TaskPriority.High),

                UrgentPriorityTasks = g.Count(t =>
                    t.Priority == TaskPriority.Urgent)
            })
            .FirstOrDefaultAsync()
            ?? new TaskStatisticsDto();

        statistics.CompletionRate =
            CalculateCompletionRate(
                statistics.CompletedTasks,
                statistics.TotalTasks);

        return statistics;
    }

    // USER STATISTICS
    private async Task<UserStatisticsDto>
        GetUserStatisticsAsync(int companyId)
    {
        return await _db.Users
            .AsNoTracking()
            .Where(u => u.CompanyId == companyId)
            .GroupBy(u => 1)
            .Select(g => new UserStatisticsDto
            {
                TotalUsers = g.Count(),

                ActiveUsers = g.Count(u =>
                    u.IsActive),

                InactiveUsers = g.Count(u =>
                    !u.IsActive),

                TotalAdmins = g.Count(u =>
                    u.Role == UserRole.Admin),

                TotalManagers = g.Count(u =>
                    u.Role == UserRole.Manager),

                TotalEmployees = g.Count(u =>
                    u.Role == UserRole.Employee)
            })
            .FirstOrDefaultAsync()
            ?? new UserStatisticsDto();
    }

    // RECENT TASKS
    private async Task<List<RecentTaskDto>>
        GetRecentTasksAsync(
            IQueryable<WorkTask> query,
            DateTime now)
    {
        var tasks = await query
            .OrderByDescending(t => t.CreatedAt)
            .ThenByDescending(t => t.Id)
            .Take(5)
            .Select(t => new
            {
                t.Id,
                t.Title,
                t.Status,
                t.Priority,
                t.ProjectId,

                ProjectName = t.Project.Name,

                t.AssignedToUserId,

                AssignedToUserName =
                    t.AssignedToUser == null
                        ? null
                        : t.AssignedToUser.FirstName +
                          " " +
                          t.AssignedToUser.LastName,

                t.DueDate,
                t.CreatedAt,
                t.UpdatedAt,
                t.CompletedAt
            })
            .ToListAsync();

        return tasks.Select(t => new RecentTaskDto
        {
            Id = t.Id,
            Title = t.Title,
            Status = t.Status.ToString(),
            Priority = t.Priority.ToString(),
            ProjectId = t.ProjectId,
            ProjectName = t.ProjectName,
            AssignedToUserId = t.AssignedToUserId,
            AssignedToUserName = t.AssignedToUserName,
            DueDate = t.DueDate,
            CreatedAt = t.CreatedAt,
            UpdatedAt = t.UpdatedAt,
            CompletedAt = t.CompletedAt,

            IsOverdue =
                t.DueDate.HasValue &&
                t.DueDate.Value < now &&
                t.Status != WorkTaskStatus.Completed
        })
        .ToList();
    }

    // COMPLETION RATE
    private static double CalculateCompletionRate(
        int completed,
        int total)
    {
        if (total == 0)
            return 0;

        return Math.Round(
            (double)completed / total * 100,
            2);
    }
}
