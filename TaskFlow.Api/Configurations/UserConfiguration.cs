using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> entity)
    {
        entity.HasKey(u => u.Id);

        entity.Property(u => u.FirstName)
            .IsRequired()
            .HasMaxLength(50);

        entity.Property(u => u.LastName)
            .IsRequired()
            .HasMaxLength(50);

        entity.Property(u => u.Email)
            .IsRequired()
            .HasMaxLength(150);

        entity.HasIndex(u => u.Email)
            .IsUnique();

        entity.Property(u => u.PasswordHash)
            .IsRequired()
            .HasMaxLength(500);

        entity.Property(u => u.Role)
            .HasConversion<int>();
    }
}