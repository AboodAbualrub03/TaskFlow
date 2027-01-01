using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskFlow.Api.DTOs.Tasks;
using TaskFlow.Api.Interfaces;

namespace TaskFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TasksController : ControllerBase
{
    private readonly ITaskService _taskService;

    public TasksController(ITaskService taskService)
    {
        _taskService = taskService;
    }

    // GET ALL TASKS
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] TaskFilterRequestDto request,
        CancellationToken cancellationToken)
    {
        var tasks = await _taskService.GetAllAsync(
            request,
            cancellationToken);

        return Ok(tasks);
    }

    // GET TASK BY ID
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var task = await _taskService.GetByIdAsync(id);

        if (task is null)
            return NotFound(new { message = "Task not found." });

        return Ok(task);
    }

    // CREATE TASK
    [HttpPost]
    public async Task<IActionResult> Create(
        CreateTaskRequestDto dto)
    {
        var result = await _taskService.CreateAsync(dto);

        return CreatedAtAction(
            nameof(GetById),
            new { id = result.Id },
            result);
    }

    // UPDATE TASK
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        UpdateTaskRequestDto dto)
    {
        var updated = await _taskService.UpdateAsync(id, dto);

        if (!updated)
            return NotFound(new { message = "Task not found." });

        return NoContent();
    }

    // UPDATE TASK STATUS
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        UpdateTaskStatusRequestDto dto)
    {
        var updated = await _taskService.UpdateStatusAsync(id, dto);

        if (!updated)
            return NotFound(new { message = "Task not found." });

        return NoContent();
    }

    // DELETE TASK
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await _taskService.DeleteAsync(id);

        if (!deleted)
            return NotFound(new { message = "Task not found." });

        return NoContent();
    }
}