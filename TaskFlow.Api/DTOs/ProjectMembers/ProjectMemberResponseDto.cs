namespace TaskFlow.Api.DTOs.ProjectMembers;

public class ProjectMemberResponseDto
{
    public int Id { get; set; }

    public int ProjectId { get; set; }

    public int UserId { get; set; }

    public string FirstName { get; set; }
        = string.Empty;

    public string LastName { get; set; }
        = string.Empty;

    public string Email { get; set; }
        = string.Empty;

    public string UserRole { get; set; }
        = string.Empty;

    public string ProjectRole { get; set; }
        = string.Empty;

    public bool IsActive { get; set; }

    public DateTime JoinedAt { get; set; }
}