
using TaskFlow.Api.DTOs.TaskComments;

namespace TaskFlow.Api.Interfaces;

public interface ITaskCommentService
{
    Task<List<TaskCommentResponseDto>> GetAllAsync(
        int taskId);

    Task<TaskCommentResponseDto?> GetByIdAsync(
        int taskId,
        int id);

    Task<TaskCommentResponseDto> CreateAsync(
        int taskId,
        CreateTaskCommentRequestDto dto);

    Task<bool> UpdateAsync(
        int taskId,
        int id,
        UpdateTaskCommentRequestDto dto);

    Task<bool> DeleteAsync(
        int taskId,
        int id);
}
