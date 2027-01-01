using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace TaskFlow.Api.DTOs.TaskAttachments;

public class UploadTaskAttachmentRequestDto
{
    [Required]
    public IFormFile File { get; set; } = null!;
}