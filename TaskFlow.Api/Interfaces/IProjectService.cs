using TaskFlow.Api.DTOs.Common;
using TaskFlow.Api.DTOs.Projects;

namespace TaskFlow.Api.Interfaces;

public interface IProjectService
{
    Task<ProjectResponseDto> CreateAsync(
        CreateProjectRequestDto dto
    );

    Task<PagedResponseDto<ProjectResponseDto>> GetAllAsync(
        ProjectFilterRequestDto request,
        CancellationToken cancellationToken = default
    );

    Task<ProjectResponseDto?> GetByIdAsync(int id);

    Task<bool> UpdateAsync(
        int id,
        UpdateProjectRequestDto dto
    );

    Task<bool> DeleteAsync(int id);
}