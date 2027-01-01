using TaskFlow.Api.DTOs.TaskAttachments;

namespace TaskFlow.Api.Interfaces;

public interface ITaskAttachmentService
{
    Task<List<TaskAttachmentResponseDto>> GetAllAsync(
        int taskId);

    Task<TaskAttachmentResponseDto> GetByIdAsync(
        int taskId, int id);

    Task<TaskAttachmentResponseDto> UploadAsync(
        int taskId, UploadTaskAttachmentRequestDto dto);

    Task<TaskAttachmentDownloadDto> DownloadAsync(
        int taskId, int id);

    Task DeleteAsync(
        int taskId, int id);
}