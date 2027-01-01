
using System.ComponentModel.DataAnnotations;

namespace TaskFlow.Api.DTOs.TaskComments;

public class CreateTaskCommentRequestDto
{
    [Required]
    [StringLength(2000, MinimumLength = 1)]
    public string Content { get; set; } = string.Empty;
}
