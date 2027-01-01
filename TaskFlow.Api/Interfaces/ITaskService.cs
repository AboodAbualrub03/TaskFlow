using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.DTOs.Tasks;

namespace TaskFlow.Api.Interfaces;

public interface ITaskService
{
    Task<TaskResponseDto> CreateAsync(
        CreateTaskRequestDto dto
    );

    Task<PagedResponseDto<TaskResponseDto>> GetAllAsync(
        TaskFilterRequestDto request,
        CancellationToken cancellationToken = default
    );

    Task<TaskResponseDto?> GetByIdAsync(int id);

    Task<bool> UpdateAsync(
        int id,
        UpdateTaskRequestDto dto
    );

    Task<bool> UpdateStatusAsync(
        int id,
        UpdateTaskStatusRequestDto dto
    );

    Task<bool> DeleteAsync(int id);
}