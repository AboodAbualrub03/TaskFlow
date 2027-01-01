using TaskFlow.Api.Enums;

namespace TaskFlow.Api.Models
{
    public class User
    {

        public int Id { get; set; }
        public int CompanyId { get; set; }

        public Company Company { get; set; } = null!;

        public string FirstName { get; set; } = string.Empty;

        public string LastName { get; set; } = string.Empty;


        public string Email { get; set; } = string.Empty;

        public string PasswordHash { get; set; } = string.Empty;

        public UserRole Role { get; set; } 

        public bool IsActive { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; } 




    }
}
