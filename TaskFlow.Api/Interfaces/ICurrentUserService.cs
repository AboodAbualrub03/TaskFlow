namespace TaskFlow.Api.Interfaces;

public interface ICurrentUserService
{
    int UserId { get; }

    int CompanyId { get; }

    string Role { get; }
}