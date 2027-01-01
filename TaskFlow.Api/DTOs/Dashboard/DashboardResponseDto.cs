namespace TaskFlow.Api.DTOs.Dashboard;

public class DashboardResponseDto
{
    public int UserId { get; set; }

    public int CompanyId { get; set; }

    public string UserName { get; set; } = string.Empty;

    public string Role { get; set; } = string.Empty;

    public DateTime GeneratedAt { get; set; }

    public ProjectStatisticsDto? ProjectStatistics { get; set; }

    public TaskStatisticsDto TaskStatistics { get; set; }
        = new();

    public TaskStatisticsDto MyTaskStatistics { get; set; }
        = new();

    public UserStatisticsDto? UserStatistics { get; set; }

    public List<RecentTaskDto> RecentTasks { get; set; }
        = new();

    public List<RecentTaskDto> MyRecentTasks { get; set; }
        = new();
}