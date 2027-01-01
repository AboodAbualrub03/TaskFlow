using TaskFlow.Api.DTOs.Auth;
using TaskFlow.Api.DTOs.Users;

namespace TaskFlow.Api.Interfaces;

public interface IAuthService
{
    Task<UserResponseDto> RegisterAsync(RegisterRequestDto dto);

    Task<AuthResponseDto?> LoginAsync(LoginRequestDto dto);
}