using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.ProjectMembers;

public class UpdateProjectMemberRoleRequestDto
{
    [Required]
    [EnumDataType(typeof(ProjectMemberRole))]
    public ProjectMemberRole? Role { get; set; }
}