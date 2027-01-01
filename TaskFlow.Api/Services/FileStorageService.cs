using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Logging;
using TaskFlow.Api.Interfaces;

namespace TaskFlow.Api.Services;

public class FileStorageService : IFileStorageService
{
    private readonly ILogger<FileStorageService> _logger;

    public string StoragePath { get; }

    private static readonly HashSet<string> AllowedExtensions =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ".pdf",
            ".png",
            ".jpg",
            ".jpeg"
        };

    public FileStorageService(
        IWebHostEnvironment environment,
        ILogger<FileStorageService> logger)
    {
        _logger = logger;

        StoragePath = Path.Combine(
            environment.ContentRootPath,
            "PrivateStorage",
            "TaskAttachments");
    }

    public string GetSafeFilePath(string storedFileName)
    {
        if (string.IsNullOrWhiteSpace(storedFileName) ||
            storedFileName.Contains('/') ||
            storedFileName.Contains('\\') ||
            storedFileName != Path.GetFileName(storedFileName) ||
            !Guid.TryParseExact(
                Path.GetFileNameWithoutExtension(storedFileName),
                "N",
                out _) ||
            !AllowedExtensions.Contains(
                Path.GetExtension(storedFileName)))
        {
            throw new InvalidOperationException(
                "Invalid stored file path.");
        }

        return Path.Combine(StoragePath, storedFileName);
    }

    public void TryDeleteFile(string storedFileName)
    {
        try
        {
            var fullPath = GetSafeFilePath(storedFileName);

            File.Delete(fullPath);
        }
        catch (Exception ex) when (
            ex is IOException ||
            ex is UnauthorizedAccessException ||
            ex is InvalidOperationException)
        {
            _logger.LogError(
                ex,
                "Failed to delete stored file {FileName}",
                storedFileName);
        }
    }
}