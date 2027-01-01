using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.DTOs.Users;

namespace TaskFlow.Api.Interfaces;

public interface IUserService
{
    Task<PagedResponseDto<UserResponseDto>> GetAllAsync(
        UserFilterRequestDto request,
        CancellationToken cancellationToken = default
    );

    Task<UserResponseDto?> GetByIdAsync(int id);

    Task<UserResponseDto> GetMeAsync();

    Task<UserResponseDto> CreateAsync(
        CreateUserRequestDto dto);

    Task<bool> UpdateAsync(
        int id,
        UpdateUserRequestDto dto);

    Task<bool> UpdateRoleAsync(
        int id,
        UpdateUserRoleRequestDto dto);

    Task<bool> UpdateStatusAsync(
        int id,
        UpdateUserStatusRequestDto dto);
}