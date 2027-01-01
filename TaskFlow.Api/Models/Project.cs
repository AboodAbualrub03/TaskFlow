using TaskFlow.Api.Enums;

namespace TaskFlow.Api.Models
{
    public class Project
    {

        public int Id { get; set; }
        public int CompanyId { get; set; }

        public Company Company { get; set; } = null!;

        public string Name { get; set; } = string.Empty;

        public string? Description { get; set; }

        public DateTime StartDate { get; set; }


        public DateTime DueDate { get; set; }


        public ProjectStatus Status { get; set; } = ProjectStatus.Planned;

        public int CreatedByUserId { get; set; }

        public User CreatedByUser { get; set; } = null!;


        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }


    }
}
