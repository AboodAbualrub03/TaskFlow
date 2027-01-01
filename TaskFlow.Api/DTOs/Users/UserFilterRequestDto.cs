using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.Users
{
    public class UserFilterRequestDto : PaginationRequestDto
    {
        [StringLength(150)]
        public string? Search { get; set; }

        [EnumDataType(typeof(UserRole))]
        public UserRole? Role { get; set; }

        public bool? IsActive { get; set; }

        [StringLength(50)]
        public string SortBy { get; set; } = "CreatedAt";

        public bool SortDescending { get; set; } = true;
    }
}