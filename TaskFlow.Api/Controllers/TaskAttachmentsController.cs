using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskFlow.Api.DTOs.TaskAttachments;
using TaskFlow.Api.Interfaces;

namespace TaskFlow.Api.Controllers;

[ApiController]
[Route("api/tasks/{taskId:int}/attachments")]
[Authorize]
public class TaskAttachmentsController : ControllerBase
{
    private readonly ITaskAttachmentService _taskAttachmentService;

    public TaskAttachmentsController(
        ITaskAttachmentService taskAttachmentService)
    {
        _taskAttachmentService = taskAttachmentService;
    }

    // GET ALL ATTACHMENTS

    [HttpGet]
    public async Task<IActionResult> GetAll(int taskId)
    {
        var attachments =
            await _taskAttachmentService.GetAllAsync(taskId);

        return Ok(attachments);
    }

    // GET ATTACHMENT BY ID

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(
        int taskId, int id)
    {
        var attachment =
            await _taskAttachmentService.GetByIdAsync(
                taskId, id);

        return Ok(attachment);
    }

    // UPLOAD ATTACHMENT

    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(11 * 1024 * 1024)]
    [RequestFormLimits(
        MultipartBodyLengthLimit = 11 * 1024 * 1024)]
    public async Task<IActionResult> Upload(
        int taskId,
        [FromForm] UploadTaskAttachmentRequestDto dto)
    {
        var attachment =
            await _taskAttachmentService.UploadAsync(
                taskId, dto);

        return CreatedAtAction(
            nameof(GetById),
            new
            {
                taskId = attachment.WorkTaskId,
                id = attachment.Id
            },
            attachment);
    }

    // DOWNLOAD ATTACHMENT

    [HttpGet("{id:int}/download")]
    public async Task<IActionResult> Download(
        int taskId, int id)
    {
        var attachment =
            await _taskAttachmentService.DownloadAsync(
                taskId, id);

        Response.Headers["X-Content-Type-Options"] =
            "nosniff";

        return File(
            attachment.FileStream,
            attachment.ContentType,
            attachment.FileName);
    }

    // DELETE ATTACHMENT

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(
        int taskId, int id)
    {
        await _taskAttachmentService.DeleteAsync(
            taskId, id);

        return NoContent();
    }
}