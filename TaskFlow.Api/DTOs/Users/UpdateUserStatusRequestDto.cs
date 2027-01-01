using System.ComponentModel.DataAnnotations;

namespace TaskFlow.Api.DTOs.Users;

public class UpdateUserStatusRequestDto
{
    [Required]
    public bool? IsActive { get; set; }
}