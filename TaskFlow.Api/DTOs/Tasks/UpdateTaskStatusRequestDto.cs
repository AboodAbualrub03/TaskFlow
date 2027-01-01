
using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.Tasks;

public class UpdateTaskStatusRequestDto
{
    [Required]
    [EnumDataType(typeof(WorkTaskStatus))]
    public WorkTaskStatus? Status { get; set; }
}
