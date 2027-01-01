
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskFlow.Api.DTOs.ProjectMembers;
using TaskFlow.Api.Interfaces;

namespace TaskFlow.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/members")]
[Authorize]
public class ProjectMembersController : ControllerBase
{
    private readonly IProjectMemberService _projectMemberService;

    public ProjectMembersController(
        IProjectMemberService projectMemberService)
    {
        _projectMemberService = projectMemberService;
    }

    // GET: api/projects/5/members
    [HttpGet]
    public async Task<IActionResult> GetAll(int projectId)
    {
        var members = await _projectMemberService
            .GetAllAsync(projectId);

        return Ok(members);
    }

    // GET: api/projects/5/members/10
    [HttpGet("{userId:int}")]
    public async Task<IActionResult> GetById(
        int projectId,
        int userId)
    {
        var member = await _projectMemberService
            .GetByIdAsync(projectId, userId);

        if (member is null)
            return NotFound();

        return Ok(member);
    }

    // POST: api/projects/5/members
    [HttpPost]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Add(
        int projectId,
        AddProjectMemberRequestDto dto)
    {
        var member = await _projectMemberService
            .AddAsync(projectId, dto);

        return CreatedAtAction(
            nameof(GetById),
            new
            {
                projectId = member.ProjectId,
                userId = member.UserId
            },
            member);
    }

    // PATCH: api/projects/5/members/10/role
    [HttpPatch("{userId:int}/role")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateRole(
        int projectId,
        int userId,
        UpdateProjectMemberRoleRequestDto dto)
    {
        await _projectMemberService
            .UpdateRoleAsync(projectId, userId, dto);

        return NoContent();
    }

    // DELETE: api/projects/5/members/10
    [HttpDelete("{userId:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Remove(
        int projectId,
        int userId)
    {
        await _projectMemberService
            .RemoveAsync(projectId, userId);

        return NoContent();
    }
}
