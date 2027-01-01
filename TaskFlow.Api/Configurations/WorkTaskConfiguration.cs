using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Configurations;

public class WorkTaskConfiguration
    : IEntityTypeConfiguration<WorkTask>
{
    public void Configure(EntityTypeBuilder<WorkTask> entity)
    {
        entity.HasKey(t => t.Id);

        entity.Property(t => t.Title)
            .IsRequired()
            .HasMaxLength(200);

        entity.Property(t => t.Description)
            .HasMaxLength(2000);

        entity.Property(t => t.Status)
            .HasConversion<int>();

        entity.Property(t => t.Priority)
            .HasConversion<int>();

        entity.HasOne(t => t.Project)
            .WithMany()
            .HasForeignKey(t => t.ProjectId)
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasOne(t => t.AssignedToUser)
            .WithMany()
            .HasForeignKey(t => t.AssignedToUserId)
            .OnDelete(DeleteBehavior.Restrict);

        entity.HasOne(t => t.CreatedByUser)
            .WithMany()
            .HasForeignKey(t => t.CreatedByUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}