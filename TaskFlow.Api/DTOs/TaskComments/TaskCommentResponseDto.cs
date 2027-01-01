
namespace TaskFlow.Api.DTOs.TaskComments;

public class TaskCommentResponseDto
{
    public int Id { get; set; }

    public string Content { get; set; } = string.Empty;

    public int WorkTaskId { get; set; }

    public int UserId { get; set; }

    public string UserName { get; set; } = string.Empty;

    public string UserRole { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }
}
