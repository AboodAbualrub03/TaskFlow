using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskFlow.Api.DTOs.Projects;
using TaskFlow.Api.Interfaces;

namespace TaskFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProjectsController : ControllerBase
{
    private readonly IProjectService _projectService;

    public ProjectsController(IProjectService projectService)
    {
        _projectService = projectService;
    }

    // GET ALL PROJECTS
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] ProjectFilterRequestDto request,
        CancellationToken cancellationToken)
    {
        var projects = await _projectService.GetAllAsync(
            request,
            cancellationToken);

        return Ok(projects);
    }

    // CREATE PROJECT
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(
        CreateProjectRequestDto dto)
    {
        var result = await _projectService.CreateAsync(dto);

        return CreatedAtAction(
            nameof(GetById),
            new { id = result.Id },
            result);
    }

    // GET PROJECT BY ID
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var project = await _projectService.GetByIdAsync(id);

        if (project is null)
        {
            return NotFound(new
            {
                message = "Project not found."
            });
        }

        return Ok(project);
    }

    // UPDATE PROJECT
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Update(
        int id,
        UpdateProjectRequestDto dto)
    {
        var updated = await _projectService.UpdateAsync(id, dto);

        if (!updated)
        {
            return NotFound(new
            {
                message = "Project not found."
            });
        }

        return NoContent();
    }

    // DELETE PROJECT
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await _projectService.DeleteAsync(id);

        if (!deleted)
        {
            return NotFound(new
            {
                message = "Project not found."
            });
        }

        return NoContent();
    }
}