
using System.ComponentModel.DataAnnotations;

namespace TaskFlow.Api.DTOs.Projects;

public class CreateProjectRequestDto
{
    [Required]
    [StringLength(150, MinimumLength = 3)]
    public string Name { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }

    [Required]
    public DateTime StartDate { get; set; }

    [Required]
    public DateTime DueDate { get; set; }
}
