
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskFlow.Api.DTOs.TaskComments;
using TaskFlow.Api.Interfaces;

namespace TaskFlow.Api.Controllers;

[ApiController]
[Route("api/tasks/{taskId:int}/comments")]
[Authorize]
public class TaskCommentsController : ControllerBase
{
    private readonly ITaskCommentService
        _taskCommentService;

    public TaskCommentsController(
        ITaskCommentService taskCommentService)
    {
        _taskCommentService = taskCommentService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        int taskId)
    {
        var comments =
            await _taskCommentService.GetAllAsync(taskId);

        return Ok(comments);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(
        int taskId,
        int id)
    {
        var comment =
            await _taskCommentService.GetByIdAsync(
                taskId, id);

        if (comment is null)
        {
            return NotFound(new
            {
                message = "Comment not found."
            });
        }

        return Ok(comment);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        int taskId,
        CreateTaskCommentRequestDto dto)
    {
        var comment =
            await _taskCommentService.CreateAsync(
                taskId, dto);

        return CreatedAtAction(
            nameof(GetById),
            new
            {
                taskId = comment.WorkTaskId,
                id = comment.Id
            },
            comment);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int taskId,
        int id,
        UpdateTaskCommentRequestDto dto)
    {
        var updated =
            await _taskCommentService.UpdateAsync(
                taskId, id, dto);

        if (!updated)
        {
            return NotFound(new
            {
                message = "Comment not found."
            });
        }

        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(
        int taskId,
        int id)
    {
        var deleted =
            await _taskCommentService.DeleteAsync(
                taskId, id);

        if (!deleted)
        {
            return NotFound(new
            {
                message = "Comment not found."
            });
        }

        return NoContent();
    }
}
