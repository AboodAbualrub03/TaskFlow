namespace TaskFlow.Api.DTOs.Dashboard;

public class ProjectStatisticsDto
{
    public int TotalProjects { get; set; }

    public int PlannedProjects { get; set; }

    public int ActiveProjects { get; set; }

    public int OnHoldProjects { get; set; }

    public int CompletedProjects { get; set; }

    public int CancelledProjects { get; set; }

    public int OverdueProjects { get; set; }

    public double CompletionRate { get; set; }
}