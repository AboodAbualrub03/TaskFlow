
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using TaskFlow.Api.Data;
using TaskFlow.Api.Enums;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Middleware;
using TaskFlow.Api.Models;
using TaskFlow.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Controllers & OpenAPI
builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Paste your JWT token only, without Bearer."
    });

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", document)] =
                new List<string>()
        });
});

// Database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// Password Hasher
builder.Services.AddScoped<
    IPasswordHasher<User>,
    PasswordHasher<User>
>();

// Authentication Service
builder.Services.AddScoped<IAuthService, AuthService>();

// Admin Seeder
builder.Services.AddScoped<AdminSeeder>();

// JWT Settings
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT Key is missing.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("JWT Issuer is missing.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("JWT Audience is missing.");

// JWT Authentication
builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme =
            JwtBearerDefaults.AuthenticationScheme;

        options.DefaultChallengeScheme =
            JwtBearerDefaults.AuthenticationScheme;
    })

.AddJwtBearer(options =>
{
    options.TokenValidationParameters =
        new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey)
            ),

            ClockSkew = TimeSpan.Zero
        };

    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var principal = context.Principal;

            var userIdClaim = principal?
                .FindFirstValue(ClaimTypes.NameIdentifier);

            var companyIdClaim = principal?
                .FindFirstValue("CompanyId");

            var roleClaim = principal?
                .FindFirstValue(ClaimTypes.Role);

            if (!int.TryParse(userIdClaim, out var userId) ||
                !int.TryParse(companyIdClaim, out var companyId) ||
                string.IsNullOrWhiteSpace(roleClaim))
            {
                context.Fail("Invalid token claims.");
                return;
            }

            var db = context.HttpContext.RequestServices
                .GetRequiredService<AppDbContext>();

            var user = await db.Users
                .AsNoTracking()
                .Where(u =>
                    u.Id == userId &&
                    u.CompanyId == companyId)
                .Select(u => new
                {
                    u.IsActive,
                    u.Role
                })
                .FirstOrDefaultAsync(
                    context.HttpContext.RequestAborted);

            if (user is null || !user.IsActive)
            {
                context.Fail("User account is unavailable.");
                return;
            }

            if (user.Role.ToString() != roleClaim)
            {
                context.Fail(
                    "User role has changed. Please login again.");
                return;
            }
        }
    };
});


// Authorization
builder.Services.AddAuthorization();

builder.Services.AddScoped<IProjectService, ProjectService>();

builder.Services.AddHttpContextAccessor();

builder.Services.AddScoped<ITaskService, TaskService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<
    IProjectMemberService,
    ProjectMemberService>();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();

builder.Services.AddScoped<ITaskCommentService, TaskCommentService>();

builder.Services.AddScoped<
    ITaskAttachmentService,
    TaskAttachmentService>();
builder.Services.AddScoped<IFileStorageService, FileStorageService>();

builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularPolicy", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
var app = builder.Build();


app.UseMiddleware<GlobalExceptionMiddleware>();
// Swagger
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Admin Bootstrap
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();

    var seeder = scope.ServiceProvider
        .GetRequiredService<AdminSeeder>();

    await seeder.SeedAsync();
}

// HTTP Pipeline
app.UseHttpsRedirection();

app.UseCors("AngularPolicy");

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();



app.Run();
