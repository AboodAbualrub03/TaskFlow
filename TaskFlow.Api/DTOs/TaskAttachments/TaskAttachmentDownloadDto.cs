namespace TaskFlow.Api.DTOs.TaskAttachments;

public class TaskAttachmentDownloadDto
{
    public Stream FileStream { get; set; } = null!;

    public string FileName { get; set; } = string.Empty;

    public string ContentType { get; set; } = string.Empty;
}