using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.Enums;

namespace TaskFlow.Api.DTOs.Tasks
{
    public class TaskFilterRequestDto : PaginationRequestDto
    {
        [StringLength(200)]
        public string? Search { get; set; }

        [Range(1, int.MaxValue)]
        public int? ProjectId { get; set; }

        [EnumDataType(typeof(WorkTaskStatus))]
        public WorkTaskStatus? Status { get; set; }

        [EnumDataType(typeof(TaskPriority))]
        public TaskPriority? Priority { get; set; }

        [Range(1, int.MaxValue)]
        public int? AssignedToUserId { get; set; }

        public bool? IsAssigned { get; set; }

        public bool? IsOverdue { get; set; }

        public DateTime? DueDateFrom { get; set; }

        public DateTime? DueDateTo { get; set; }

        [StringLength(50)]
        public string SortBy { get; set; } = "CreatedAt";

        public bool SortDescending { get; set; } = true;
    }
}