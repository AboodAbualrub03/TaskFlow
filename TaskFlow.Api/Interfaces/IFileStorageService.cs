namespace TaskFlow.Api.Interfaces;

public interface IFileStorageService
{
    string StoragePath { get; }

    string GetSafeFilePath(string storedFileName);

    void TryDeleteFile(string storedFileName);
}