
using System.Security.Claims;
using TaskFlow.Api.Interfaces;
using Microsoft.AspNetCore.Http;

namespace TaskFlow.Api.Services;

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    private ClaimsPrincipal User =>
        _httpContextAccessor.HttpContext?.User
        ?? throw new UnauthorizedAccessException(
            "User is not authenticated.");

    public int UserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException("User ID claim is missing."));

    public int CompanyId =>
        int.Parse(User.FindFirstValue("CompanyId")
            ?? throw new UnauthorizedAccessException("Company ID claim is missing."));

    public string Role =>
        User.FindFirstValue(ClaimTypes.Role)
        ?? throw new UnauthorizedAccessException("User role claim is missing.");
}
