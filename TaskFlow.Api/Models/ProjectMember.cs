using TaskFlow.Api.Enums;

namespace TaskFlow.Api.Models
{
    public class ProjectMember
    {
        public int Id { get; set; }

        public int ProjectId { get; set; }

        public Project Project { get; set; } = null!;

        public int UserId { get; set; }

        public User User { get; set; } = null!;

        public ProjectMemberRole Role { get; set; } = ProjectMemberRole.Member;


        public DateTime JoinedAt { get; set; } = DateTime.UtcNow;



    }
}
