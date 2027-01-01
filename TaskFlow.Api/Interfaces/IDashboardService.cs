using TaskFlow.Api.DTOs.Dashboard;

namespace TaskFlow.Api.Interfaces;

public interface IDashboardService
{
    Task<DashboardResponseDto> GetDashboardAsync();
}