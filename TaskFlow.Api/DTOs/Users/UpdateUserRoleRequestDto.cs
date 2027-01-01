using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.Users;

public class UpdateUserRoleRequestDto
{
    [Required]
    [EnumDataType(typeof(UserRole))]
    public UserRole? Role { get; set; }
}