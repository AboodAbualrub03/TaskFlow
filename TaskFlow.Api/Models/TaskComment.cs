namespace TaskFlow.Api.Models
{
    public class TaskComment
    {
        public int Id { get; set; }

        public string Content { get; set; } = string.Empty;

        public int WorkTaskId { get; set; }

        public WorkTask WorkTask { get; set; } = null!;

        public int UserId { get; set; }

        public User User { get; set; } = null!;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;


        public DateTime? UpdatedAt { get; set; }

    }
}
