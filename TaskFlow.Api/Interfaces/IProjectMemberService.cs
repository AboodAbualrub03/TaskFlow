using TaskFlow.Api.DTOs.ProjectMembers;

namespace TaskFlow.Api.Interfaces;

public interface IProjectMemberService
{
    Task<List<ProjectMemberResponseDto>> GetAllAsync(
        int projectId);

    Task<ProjectMemberResponseDto?> GetByIdAsync(
        int projectId,
        int userId);

    Task<ProjectMemberResponseDto> AddAsync(
        int projectId,
        AddProjectMemberRequestDto dto);

    Task<bool> UpdateRoleAsync(
        int projectId,
        int userId,
        UpdateProjectMemberRoleRequestDto dto);

    Task<bool> RemoveAsync(
        int projectId,
        int userId);
}