namespace TaskFlow.Api.DTOs.Dashboard;

public class UserStatisticsDto
{
    public int TotalUsers { get; set; }

    public int ActiveUsers { get; set; }

    public int InactiveUsers { get; set; }

    public int TotalAdmins { get; set; }

    public int TotalManagers { get; set; }

    public int TotalEmployees { get; set; }
}