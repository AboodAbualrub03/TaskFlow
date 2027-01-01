namespace TaskFlow.Api.DTOs.Dashboard;

public class TaskStatisticsDto
{
    public int TotalTasks { get; set; }

    // Status Statistics
    public int TodoTasks { get; set; }

    public int InProgressTasks { get; set; }

    public int InReviewTasks { get; set; }

    public int CompletedTasks { get; set; }

    // Assignment Statistics
    public int AssignedTasks { get; set; }

    public int UnassignedTasks { get; set; }

    // Deadline Statistics
    public int OverdueTasks { get; set; }

    public int DueTodayTasks { get; set; }

    public int DueThisWeekTasks { get; set; }

    // Priority Statistics
    public int LowPriorityTasks { get; set; }

    public int MediumPriorityTasks { get; set; }

    public int HighPriorityTasks { get; set; }

    public int UrgentPriorityTasks { get; set; }

    // Performance
    public double CompletionRate { get; set; }
}