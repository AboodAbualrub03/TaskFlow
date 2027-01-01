
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class AdminSeeder
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AdminSeeder> _logger;

    public AdminSeeder(
        AppDbContext db,
        IPasswordHasher<User> passwordHasher,
        IConfiguration configuration,
        ILogger<AdminSeeder> logger)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SeedAsync()
    {
        // 1. Get Default Company
        var company = await _db.Companies
            .FirstOrDefaultAsync(c => c.Name == "Default Company");

        if (company == null)
        {
            throw new InvalidOperationException(
                "Default Company was not found.");
        }

        // 2. Check if Admin already exists
        var adminExists = await _db.Users
            .AnyAsync(u => u.Role == UserRole.Admin);

        if (adminExists)
        {
            _logger.LogInformation(
                "Admin already exists. Seeding skipped.");

            return;
        }

        // 3. Read credentials from User Secrets
        var email = _configuration["BootstrapAdmin:Email"];
        var password = _configuration["BootstrapAdmin:Password"];

        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(password))
        {
            throw new InvalidOperationException(
                "Bootstrap Admin credentials are missing.");
        }

        email = email.Trim().ToLowerInvariant();

        if (password.Length < 12)
        {
            throw new InvalidOperationException(
                "Bootstrap Admin password must be at least 12 characters.");
        }

        // 4. Check if email already exists
        var emailExists = await _db.Users
            .AnyAsync(u => u.Email == email);

        if (emailExists)
        {
            throw new InvalidOperationException(
                "Bootstrap Admin email belongs to an existing non-admin user.");
        }

        // 5. Create Admin
        var admin = new User
        {
            FirstName = "System",
            LastName = "Administrator",
            Email = email,
            CompanyId = company.Id,
            Role = UserRole.Admin,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        // 6. Hash Password
        admin.PasswordHash = _passwordHasher.HashPassword(
            admin,
            password
        );

        // 7. Save to Database
        _db.Users.Add(admin);

        await _db.SaveChangesAsync();

        _logger.LogInformation(
            "Initial Admin account created successfully.");
    }
}
