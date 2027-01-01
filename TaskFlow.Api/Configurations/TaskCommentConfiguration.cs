using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Configurations;

public class TaskCommentConfiguration
    : IEntityTypeConfiguration<TaskComment>
{
    public void Configure(EntityTypeBuilder<TaskComment> entity)
    {
        entity.HasKey(c => c.Id);

        entity.Property(c => c.Content)
            .IsRequired()
            .HasMaxLength(2000);

        entity.HasOne(c => c.WorkTask)
            .WithMany()
            .HasForeignKey(c => c.WorkTaskId)
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasOne(c => c.User)
            .WithMany()
            .HasForeignKey(c => c.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}