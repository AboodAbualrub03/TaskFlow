using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.Projects
{
    public class ProjectFilterRequestDto : PaginationRequestDto
    {
        [StringLength(200)]
        public string? Search { get; set; }

        [EnumDataType(typeof(ProjectStatus))]
        public ProjectStatus? Status { get; set; }

        [Range(1, int.MaxValue)]
        public int? CreatedByUserId { get; set; }

        public bool? IsOverdue { get; set; }

        public DateTime? StartDateFrom { get; set; }

        public DateTime? StartDateTo { get; set; }

        public DateTime? DueDateFrom { get; set; }

        public DateTime? DueDateTo { get; set; }

        [StringLength(50)]
        public string SortBy { get; set; } = "CreatedAt";

        public bool SortDescending { get; set; } = true;
    }
}