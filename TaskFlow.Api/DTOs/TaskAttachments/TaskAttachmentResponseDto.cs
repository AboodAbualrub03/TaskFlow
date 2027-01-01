namespace TaskFlow.Api.DTOs.TaskAttachments;

public class TaskAttachmentResponseDto
{
    public int Id { get; set; }

    public string FileName { get; set; } = string.Empty;

    public string ContentType { get; set; } = string.Empty;

    public long FileSize { get; set; }

    public int WorkTaskId { get; set; }

    public int UploadedByUserId { get; set; }

    public string UploadedByUserName { get; set; } = string.Empty;

    public DateTime UploadedAt { get; set; }
}