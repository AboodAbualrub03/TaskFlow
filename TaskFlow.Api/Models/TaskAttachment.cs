namespace TaskFlow.Api.Models
{
    public class TaskAttachment
    {
        public int Id { get; set; }

        public string FileName { get; set; } = string.Empty;

        public string StoredFileName { get; set; } = string.Empty;

        public string FilePath { get; set; } = string.Empty;

        public string ContentType { get; set; } = string.Empty;

        public long FileSize { get; set; }

        public int WorkTaskId { get; set; }

        public WorkTask WorkTask { get; set; } = null!;

        public int UploadedByUserId { get; set; }

        public User UploadedByUser { get; set; } = null!;

        public DateTime UploadedAt { get; set; } = DateTime.UtcNow;


    }
}
