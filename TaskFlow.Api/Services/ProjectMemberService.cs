
using System.Data;
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.ProjectMembers;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class ProjectMemberService : IProjectMemberService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public ProjectMemberService(
        AppDbContext db,
        ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // GET ALL PROJECT MEMBERS
    public async Task<List<ProjectMemberResponseDto>> GetAllAsync(
        int projectId)
    {
        await EnsureProjectExistsAsync(projectId);

        await EnsureViewPermissionAsync(projectId);

        return await GetMembersQuery(projectId)
            .OrderBy(pm => pm.JoinedAt)
            .Select(pm => new ProjectMemberResponseDto
            {
                Id = pm.Id,
                ProjectId = pm.ProjectId,
                UserId = pm.UserId,
                FirstName = pm.User.FirstName,
                LastName = pm.User.LastName,
                Email = pm.User.Email,
                UserRole = pm.User.Role.ToString(),
                ProjectRole = pm.Role.ToString(),
                IsActive = pm.User.IsActive,
                JoinedAt = pm.JoinedAt
            })
            .ToListAsync();
    }

    // GET MEMBER BY USER ID
    public async Task<ProjectMemberResponseDto?> GetByIdAsync(
        int projectId,
        int userId)
    {
        await EnsureProjectExistsAsync(projectId);

        await EnsureViewPermissionAsync(projectId);

        var member = await GetMembersQuery(projectId)
            .Include(pm => pm.User)
            .FirstOrDefaultAsync(pm => pm.UserId == userId);

        return member is null
            ? null
            : MapToResponse(member);
    }

    // ADD PROJECT MEMBER
    public async Task<ProjectMemberResponseDto> AddAsync(
        int projectId,
        AddProjectMemberRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureProjectExistsAsync(projectId);

        await EnsureManagementPermissionAsync(projectId);

        ValidateRole(dto.Role);

        if (dto.Role == ProjectMemberRole.ProjectManager &&
            _currentUser.Role != "Admin")
        {
            throw new UnauthorizedAccessException(
                "Only Admin can assign project managers.");
        }

        var user = await _db.Users
            .FirstOrDefaultAsync(u =>
                u.Id == dto.UserId &&
                u.CompanyId == _currentUser.CompanyId);

        if (user is null)
            throw new KeyNotFoundException(
                "User not found.");

        if (!user.IsActive)
            throw new ArgumentException(
                "Cannot add an inactive user.");

        ValidateProjectManagerRole(user, dto.Role);

        var alreadyExists = await _db.ProjectMembers
            .AnyAsync(pm =>
                pm.ProjectId == projectId &&
                pm.UserId == dto.UserId);

        if (alreadyExists)
            throw new ArgumentException(
                "User is already a member of this project.");

        var member = new ProjectMember
        {
            ProjectId = projectId,
            UserId = user.Id,
            User = user,
            Role = dto.Role,
            JoinedAt = DateTime.UtcNow
        };

        _db.ProjectMembers.Add(member);

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return MapToResponse(member);
    }

    // UPDATE PROJECT MEMBER ROLE
    public async Task<bool> UpdateRoleAsync(
        int projectId,
        int userId,
        UpdateProjectMemberRoleRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureProjectExistsAsync(projectId);

        if (_currentUser.Role != "Admin")
            throw new UnauthorizedAccessException(
                "Only Admin can update project member roles.");

        if (!dto.Role.HasValue)
            throw new ArgumentException(
                "Project member role is required.");

        ValidateRole(dto.Role.Value);

        var member = await GetMemberAsync(
            projectId,
            userId);

        if (member.Role == dto.Role.Value)
        {
            await transaction.CommitAsync();
            return true;
        }

        if (dto.Role.Value == ProjectMemberRole.ProjectManager)
        {
            if (!member.User.IsActive)
                throw new ArgumentException(
                    "Cannot promote an inactive user.");

            ValidateProjectManagerRole(
                member.User,
                dto.Role.Value);
        }

        if (member.Role == ProjectMemberRole.ProjectManager &&
            dto.Role.Value != ProjectMemberRole.ProjectManager &&
            member.User.IsActive &&
            (member.User.Role == UserRole.Admin ||
             member.User.Role == UserRole.Manager))
        {
            await EnsureAnotherActiveProjectManagerAsync(
                projectId,
                userId);
        }

        member.Role = dto.Role.Value;

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }

    // REMOVE PROJECT MEMBER
    public async Task<bool> RemoveAsync(
        int projectId,
        int userId)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureProjectExistsAsync(projectId);

        await EnsureManagementPermissionAsync(projectId);

        var member = await GetMemberAsync(
            projectId,
            userId);

        if (member.Role == ProjectMemberRole.ProjectManager)
        {
            if (_currentUser.Role != "Admin")
                throw new UnauthorizedAccessException(
                    "Only Admin can remove project managers.");

            if (member.User.IsActive &&
                (member.User.Role == UserRole.Admin ||
                 member.User.Role == UserRole.Manager))
            {
                await EnsureAnotherActiveProjectManagerAsync(
                    projectId,
                    userId);
            }
        }

        var hasAssignedTasks = await _db.WorkTasks
            .AnyAsync(t =>
                t.ProjectId == projectId &&
                t.AssignedToUserId == userId);

        if (hasAssignedTasks)
            throw new ArgumentException(
                "Reassign or unassign the user's tasks before removing the member.");

        _db.ProjectMembers.Remove(member);

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }

    // HELPER: ENSURE PROJECT EXISTS
    private async Task EnsureProjectExistsAsync(
        int projectId)
    {
        var exists = await _db.Projects
            .AnyAsync(p =>
                p.Id == projectId &&
                p.CompanyId == _currentUser.CompanyId);

        if (!exists)
            throw new KeyNotFoundException(
                "Project not found.");
    }

    // HELPER: CHECK VIEW PERMISSION
    private async Task EnsureViewPermissionAsync(
        int projectId)
    {
        if (_currentUser.Role == "Admin")
            return;

        var isMember = await GetMembersQuery(projectId)
            .AnyAsync(pm =>
                pm.UserId == _currentUser.UserId &&
                pm.User.IsActive);

        if (!isMember)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
    }

    // HELPER: CHECK MANAGEMENT PERMISSION
    private async Task EnsureManagementPermissionAsync(
        int projectId)
    {
        if (_currentUser.Role == "Admin")
            return;

        if (_currentUser.Role != "Manager")
            throw new UnauthorizedAccessException(
                "You are not allowed to manage project members.");

        var isProjectManager = await GetMembersQuery(projectId)
            .AnyAsync(pm =>
                pm.UserId == _currentUser.UserId &&
                pm.Role == ProjectMemberRole.ProjectManager &&
                pm.User.IsActive &&
                pm.User.Role == UserRole.Manager);

        if (!isProjectManager)
            throw new UnauthorizedAccessException(
                "Only the project manager can manage members.");
    }

    // HELPER: GET MEMBERS QUERY
    private IQueryable<ProjectMember> GetMembersQuery(
        int projectId)
    {
        return _db.ProjectMembers
            .AsNoTracking()
            .Where(pm =>
                pm.ProjectId == projectId &&
                pm.Project.CompanyId == _currentUser.CompanyId &&
                pm.User.CompanyId == _currentUser.CompanyId);
    }

    // HELPER: GET TRACKED MEMBER
    private async Task<ProjectMember> GetMemberAsync(
        int projectId,
        int userId)
    {
        var member = await _db.ProjectMembers
            .Include(pm => pm.User)
            .FirstOrDefaultAsync(pm =>
                pm.ProjectId == projectId &&
                pm.UserId == userId &&
                pm.Project.CompanyId == _currentUser.CompanyId &&
                pm.User.CompanyId == _currentUser.CompanyId);

        if (member is null)
            throw new KeyNotFoundException(
                "Project member not found.");

        return member;
    }

    // HELPER: PROTECT LAST ACTIVE PROJECT MANAGER
    private async Task EnsureAnotherActiveProjectManagerAsync(
        int projectId,
        int excludedUserId)
    {
        var anotherManagerExists =
            await GetMembersQuery(projectId)
                .AnyAsync(pm =>
                    pm.UserId != excludedUserId &&
                    pm.Role == ProjectMemberRole.ProjectManager &&
                    pm.User.IsActive &&
                    (pm.User.Role == UserRole.Admin ||
                     pm.User.Role == UserRole.Manager));

        if (!anotherManagerExists)
            throw new ArgumentException(
                "The project must have at least one active project manager.");
    }

    // HELPER: VALIDATE ROLE
    private static void ValidateRole(
        ProjectMemberRole role)
    {
        if (!Enum.IsDefined(typeof(ProjectMemberRole), role))
            throw new ArgumentException(
                "Invalid project member role.");
    }

    // HELPER: VALIDATE PROJECT MANAGER ROLE
    private static void ValidateProjectManagerRole(
        User user,
        ProjectMemberRole role)
    {
        if (role == ProjectMemberRole.ProjectManager &&
            user.Role != UserRole.Admin &&
            user.Role != UserRole.Manager)
        {
            throw new ArgumentException(
                "Only Admin or Manager can be assigned as project manager.");
        }
    }

    // HELPER: MAP TO RESPONSE
    private static ProjectMemberResponseDto MapToResponse(
        ProjectMember member)
    {
        return new ProjectMemberResponseDto
        {
            Id = member.Id,
            ProjectId = member.ProjectId,
            UserId = member.UserId,
            FirstName = member.User.FirstName,
            LastName = member.User.LastName,
            Email = member.User.Email,
            UserRole = member.User.Role.ToString(),
            ProjectRole = member.Role.ToString(),
            IsActive = member.User.IsActive,
            JoinedAt = member.JoinedAt
        };
    }
}
