namespace TaskFlow.Api.Models;

public class Company
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public ICollection<User> Users { get; set; }
        = new List<User>();

    public ICollection<Project> Projects { get; set; }
        = new List<Project>();
}