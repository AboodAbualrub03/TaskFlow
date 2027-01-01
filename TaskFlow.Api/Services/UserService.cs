
using System.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.DTOs.Users;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Helpers;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class UserService : IUserService
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly IPasswordHasher<User> _passwordHasher;

    public UserService(
        AppDbContext db,
        ICurrentUserService currentUser,
        IPasswordHasher<User> passwordHasher)
    {
        _db = db;
        _currentUser = currentUser;
        _passwordHasher = passwordHasher;
    }

    // GET ALL USERS
    // GET ALL USERS
    public async Task<PagedResponseDto<UserResponseDto>> GetAllAsync(
        UserFilterRequestDto request,
        CancellationToken cancellationToken = default)
    {
        await EnsureAdminAsync();

        // Company Isolation
        var query =
            from u in _db.Users.AsNoTracking()
            where u.CompanyId == _currentUser.CompanyId
            select u;

        // Search
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();

            query =
                from u in query
                where u.FirstName.Contains(search) ||
                      u.LastName.Contains(search) ||
                      (u.FirstName + " " + u.LastName).Contains(search) ||
                      u.Email.Contains(search)
                select u;
        }

        // Filter By Role
        if (request.Role.HasValue)
        {
            if (!Enum.IsDefined(typeof(UserRole), request.Role.Value))
            {
                throw new ArgumentException("Invalid user role.");
            }

            query =
                from u in query
                where u.Role == request.Role.Value
                select u;
        }

        // Filter By Account Status
        if (request.IsActive.HasValue)
        {
            query =
                from u in query
                where u.IsActive == request.IsActive.Value
                select u;
        }

        // Sorting
        var sortBy = request.SortBy?.Trim().ToLowerInvariant();
        var descending = request.SortDescending;

        var orderedQuery = sortBy switch
        {
            "id" => descending
                ? query.OrderByDescending(u => u.Id)
                : query.OrderBy(u => u.Id),

            "firstname" => descending
                ? query.OrderByDescending(u => u.FirstName)
                : query.OrderBy(u => u.FirstName),

            "lastname" => descending
                ? query.OrderByDescending(u => u.LastName)
                : query.OrderBy(u => u.LastName),

            "email" => descending
                ? query.OrderByDescending(u => u.Email)
                : query.OrderBy(u => u.Email),

            "role" => descending
                ? query.OrderByDescending(u => u.Role)
                : query.OrderBy(u => u.Role),

            "isactive" => descending
                ? query.OrderByDescending(u => u.IsActive)
                : query.OrderBy(u => u.IsActive),

            "updatedat" => descending
                ? query.OrderByDescending(u => u.UpdatedAt)
                : query.OrderBy(u => u.UpdatedAt),

            "createdat" or null or "" => descending
                ? query.OrderByDescending(u => u.CreatedAt)
                : query.OrderBy(u => u.CreatedAt),

            _ => throw new ArgumentException("Invalid user sort field.")
        };

        // Projection
        var resultQuery =
            from u in orderedQuery.ThenBy(u => u.Id)
            select new
            {
                u.Id,
                u.CompanyId,
                u.FirstName,
                u.LastName,
                u.Email,
                u.Role,
                u.IsActive,
                u.CreatedAt,
                u.UpdatedAt
            };

        // Pagination
        var page = await resultQuery.ToPagedResponseAsync(
            request,
            cancellationToken);

        // Mapping
        var items =
            from u in page.Items
            select new UserResponseDto
            {
                Id = u.Id,
                CompanyId = u.CompanyId,
                FirstName = u.FirstName,
                LastName = u.LastName,
                Email = u.Email,
                Role = u.Role.ToString(),
                IsActive = u.IsActive,
                CreatedAt = u.CreatedAt,
                UpdatedAt = u.UpdatedAt
            };

        return new PagedResponseDto<UserResponseDto>
        {
            Items = items.ToList(),
            PageNumber = page.PageNumber,
            PageSize = page.PageSize,
            TotalCount = page.TotalCount
        };
    }

    // GET USER BY ID
    public async Task<UserResponseDto?> GetByIdAsync(int id)
    {
        await EnsureAdminAsync();

        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u =>
                u.Id == id &&
                u.CompanyId == _currentUser.CompanyId);

        return user is null
            ? null
            : MapToResponse(user);
    }

    // GET CURRENT USER
    public async Task<UserResponseDto> GetMeAsync()
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u =>
                u.Id == _currentUser.UserId &&
                u.CompanyId == _currentUser.CompanyId &&
                u.IsActive);

        if (user is null)
            throw new UnauthorizedAccessException(
                "User account is unavailable.");

        return MapToResponse(user);
    }

    // CREATE USER
    public async Task<UserResponseDto> CreateAsync(
        CreateUserRequestDto dto)
    {
        await EnsureAdminAsync();

        ValidateNames(dto.FirstName, dto.LastName);

        if (!Enum.IsDefined(typeof(UserRole), dto.Role))
            throw new ArgumentException("Invalid user role.");

        if (string.IsNullOrWhiteSpace(dto.Password) ||
            dto.Password.Length < 12 ||
            dto.Password.Length > 128)
        {
            throw new ArgumentException(
                "Password must contain 12 to 128 characters.");
        }

        var email = NormalizeEmail(dto.Email);

        var emailExists = await _db.Users
            .AnyAsync(u => u.Email == email);

        if (emailExists)
            throw new ArgumentException(
                "Email is already registered.");

        var user = new User
        {
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim(),
            Email = email,
            CompanyId = _currentUser.CompanyId,
            Role = dto.Role,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            dto.Password);

        _db.Users.Add(user);

        await _db.SaveChangesAsync();

        return MapToResponse(user);
    }

    // UPDATE USER
    public async Task<bool> UpdateAsync(
        int id,
        UpdateUserRequestDto dto)
    {
        await EnsureAdminAsync();

        var user = await GetCompanyUserAsync(id);

        ValidateNames(dto.FirstName, dto.LastName);

        var email = NormalizeEmail(dto.Email);

        var emailExists = await _db.Users
            .AnyAsync(u =>
                u.Email == email &&
                u.Id != id);

        if (emailExists)
            throw new ArgumentException(
                "Email is already registered.");

        user.FirstName = dto.FirstName.Trim();
        user.LastName = dto.LastName.Trim();
        user.Email = email;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return true;
    }

    // UPDATE USER ROLE
    public async Task<bool> UpdateRoleAsync(
        int id,
        UpdateUserRoleRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureAdminAsync();

        if (!dto.Role.HasValue ||
            !Enum.IsDefined(typeof(UserRole), dto.Role.Value))
        {
            throw new ArgumentException("Invalid user role.");
        }

        var user = await GetCompanyUserAsync(id);

        if (user.Role == dto.Role.Value)
        {
            await transaction.CommitAsync();
            return true;
        }

        if (user.Role == UserRole.Admin &&
            user.IsActive &&
            dto.Role.Value != UserRole.Admin)
        {
            await EnsureAnotherActiveAdminAsync(user.Id);
        }

        if (user.IsActive &&
          (user.Role == UserRole.Admin ||
           user.Role == UserRole.Manager) &&
           dto.Role.Value == UserRole.Employee)
        {
            await EnsureProjectsHaveAnotherManagerAsync(user.Id);
        }
        user.Role = dto.Role.Value;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }

    // UPDATE USER STATUS
    public async Task<bool> UpdateStatusAsync(
        int id,
        UpdateUserStatusRequestDto dto)
    {
        await using var transaction =
            await _db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable);

        await EnsureAdminAsync();

        if (!dto.IsActive.HasValue)
            throw new ArgumentException(
                "Account status is required.");

        var user = await GetCompanyUserAsync(id);

        if (user.IsActive == dto.IsActive.Value)
        {
            await transaction.CommitAsync();
            return true;
        }

        if (!dto.IsActive.Value &&
            user.Role == UserRole.Admin &&
            user.IsActive)
        {
            await EnsureAnotherActiveAdminAsync(user.Id);
        }
        if (user.IsActive &&
            dto.IsActive == false &&
            (user.Role == UserRole.Admin ||
              user.Role == UserRole.Manager))
              {
            await EnsureProjectsHaveAnotherManagerAsync(user.Id);
              }
        user.IsActive = dto.IsActive.Value;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        await transaction.CommitAsync();

        return true;
    }

    // HELPER: ENSURE ADMIN PERMISSION
    private async Task EnsureAdminAsync()
    {
        var isAdmin = await _db.Users
            .AnyAsync(u =>
                u.Id == _currentUser.UserId &&
                u.CompanyId == _currentUser.CompanyId &&
                u.Role == UserRole.Admin &&
                u.IsActive);

        if (!isAdmin)
            throw new UnauthorizedAccessException(
                "Only active administrators can manage users.");
    }

    // HELPER: GET USER FROM CURRENT COMPANY
    private async Task<User> GetCompanyUserAsync(int id)
    {
        var user = await _db.Users
            .FirstOrDefaultAsync(u =>
                u.Id == id &&
                u.CompanyId == _currentUser.CompanyId);

        if (user is null)
            throw new KeyNotFoundException(
                "User not found.");

        return user;
    }

    // HELPER: PROTECT LAST ACTIVE ADMIN
    private async Task EnsureAnotherActiveAdminAsync(
        int excludedUserId)
    {
        var anotherAdminExists = await _db.Users
            .AnyAsync(u =>
                u.CompanyId == _currentUser.CompanyId &&
                u.Id != excludedUserId &&
                u.Role == UserRole.Admin &&
                u.IsActive);

        if (!anotherAdminExists)
            throw new ArgumentException(
                "The company must have at least one active administrator.");
    }

    // HELPER: VALIDATE NAMES
    private static void ValidateNames(
        string firstName,
        string lastName)
    {
        if (string.IsNullOrWhiteSpace(firstName) ||
            firstName.Trim().Length < 2 ||
            firstName.Trim().Length > 50)
        {
            throw new ArgumentException(
                "First name must contain 2 to 50 characters.");
        }

        if (string.IsNullOrWhiteSpace(lastName) ||
            lastName.Trim().Length < 2 ||
            lastName.Trim().Length > 50)
        {
            throw new ArgumentException(
                "Last name must contain 2 to 50 characters.");
        }
    }

    // HELPER: NORMALIZE EMAIL
    private static string NormalizeEmail(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new ArgumentException(
                "Email is required.");

        var normalizedEmail =
            email.Trim().ToLowerInvariant();

        var validator =
            new System.ComponentModel.DataAnnotations.EmailAddressAttribute();

        if (normalizedEmail.Length > 150 ||
            !validator.IsValid(normalizedEmail))
        {
            throw new ArgumentException(
                "Invalid email address.");
        }

        return normalizedEmail;
    }

    // HELPER: MAP USER TO DTO
    private static UserResponseDto MapToResponse(User user)
    {
        return new UserResponseDto
        {
            Id = user.Id,
            CompanyId = user.CompanyId,
            FirstName = user.FirstName,
            LastName = user.LastName,
            Email = user.Email,
            Role = user.Role.ToString(),
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            UpdatedAt = user.UpdatedAt
        };
    }

    private async Task EnsureProjectsHaveAnotherManagerAsync(
        int userId)
    {
        var hasProjectWithoutAnotherManager =
            await _db.ProjectMembers.AnyAsync(pm =>
                pm.UserId == userId &&
                pm.Project.CompanyId == _currentUser.CompanyId &&
                pm.Role == ProjectMemberRole.ProjectManager &&

                !_db.ProjectMembers.Any(other =>
                    other.ProjectId == pm.ProjectId &&
                    other.UserId != userId &&
                    other.Role == ProjectMemberRole.ProjectManager &&
                    other.User.CompanyId == _currentUser.CompanyId &&
                    other.User.IsActive &&
                    (other.User.Role == UserRole.Admin ||
                     other.User.Role == UserRole.Manager)));

        if (hasProjectWithoutAnotherManager)
        {
            throw new ArgumentException(
                "User is the last active manager of one or more projects.");
        }
    }

}
