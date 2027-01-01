using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs.Auth;
using TaskFlow.Api.DTOs.Users;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services
{
    public class AuthService : IAuthService
    {
        private readonly AppDbContext _db;

        private readonly IPasswordHasher<User> _passwordHasher;

        private readonly IConfiguration _configuration;

        public AuthService(AppDbContext db, IPasswordHasher<User> passwordHasher, IConfiguration configuration)
        {
            _db = db;
            _passwordHasher = passwordHasher;
            _configuration = configuration;
        }

        public async Task<UserResponseDto> RegisterAsync(RegisterRequestDto dto)
        {

            var company = await _db.Companies
    .SingleOrDefaultAsync(c => c.Name == "Default Company");

            if (company is null)
            {
                throw new InvalidOperationException(
                    "Default Company was not found.");
            }
            // Normalize Email 

            var email = dto.Email.Trim().ToLowerInvariant();

            // check if Email already exists

            var emailExists = await _db.Users
                .AnyAsync(u => u.Email == email);

            if(emailExists)
            {

                throw new InvalidOperationException("Email is already registered.");     
            }


            var user = new User
            {
                FirstName = dto.FirstName.Trim(),
                LastName = dto.LastName.Trim(),
                Email = email,

                CompanyId = company.Id,

                Role = UserRole.Employee,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };
            user.PasswordHash = _passwordHasher.HashPassword(
                user,
                dto.Password
                );
            _db.Users.Add(user);

            await _db.SaveChangesAsync();

            return new UserResponseDto
            {
                Id = user.Id,
                CompanyId = user.CompanyId,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Email = user.Email,
                Role = user.Role.ToString(),
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt
            };
        }

        public async Task<AuthResponseDto?> LoginAsync(
       LoginRequestDto dto)
        {
            // 1. Normalize Email
            var email = dto.Email.Trim().ToLowerInvariant();

            // 2. Find User
            var user = await _db.Users
                .FirstOrDefaultAsync(u => u.Email == email);

            // 3. Check User
            if (user is null || !user.IsActive)
            {
                return null;
            }

            // 4. Verify Password
            var passwordResult = _passwordHasher.VerifyHashedPassword(
                user,
                user.PasswordHash,
                dto.Password
            );

            if (passwordResult == PasswordVerificationResult.Failed)
            {
                return null;
            }

            // 5. Generate JWT
            var token = GenerateJwtToken(user);

            // 6. Return Response
            return new AuthResponseDto
            {
                UserId = user.Id,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Email = user.Email,
                Role = user.Role.ToString(),
                Token = token,
                ExpiresAt = DateTime.UtcNow.AddMinutes(
                    _configuration.GetValue<int>("Jwt:ExpiryMinutes")
                )
            };
        }


        private string GenerateJwtToken(User user)
        {
            var jwtKey = _configuration["Jwt:Key"]!;

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey)
            );

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256
            );

             var claims = new[]
            {
                  new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),

                  new Claim(ClaimTypes.Name,
                   $"{user.FirstName} {user.LastName}"),

                  new Claim(ClaimTypes.Email, user.Email),

                  new Claim(ClaimTypes.Role, user.Role.ToString()),
                  new Claim("CompanyId", user.CompanyId.ToString())
             };

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(
                    _configuration.GetValue<int>("Jwt:ExpiryMinutes")
                ),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }


    }
}
