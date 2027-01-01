using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.ProjectMembers;

public class AddProjectMemberRequestDto
{
    [Required]
    [Range(1, int.MaxValue)]
    public int UserId { get; set; }

    [EnumDataType(typeof(ProjectMemberRole))]
    public ProjectMemberRole Role { get; set; }
        = ProjectMemberRole.Member;
}