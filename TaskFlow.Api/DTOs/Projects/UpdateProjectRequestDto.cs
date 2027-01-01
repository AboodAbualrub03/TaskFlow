
using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.Projects;

public class UpdateProjectRequestDto
{
    [Required]
    [StringLength(150, MinimumLength = 3)]
    public string Name { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }

    public DateTime StartDate { get; set; }

    public DateTime DueDate { get; set; }

    [Required]
    [EnumDataType(typeof(ProjectStatus))]
    public ProjectStatus Status { get; set; }
}
