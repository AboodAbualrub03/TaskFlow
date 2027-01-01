using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Configurations;

public class TaskAttachmentConfiguration
    : IEntityTypeConfiguration<TaskAttachment>
{
    public void Configure(EntityTypeBuilder<TaskAttachment> entity)
    {
        entity.HasKey(a => a.Id);

        entity.Property(a => a.FileName)
            .IsRequired()
            .HasMaxLength(255);

        entity.Property(a => a.StoredFileName)
            .IsRequired()
            .HasMaxLength(255);

        entity.Property(a => a.FilePath)
            .IsRequired()
            .HasMaxLength(500);

        entity.Property(a => a.ContentType)
            .IsRequired()
            .HasMaxLength(150);

        entity.HasOne(a => a.WorkTask)
            .WithMany()
            .HasForeignKey(a => a.WorkTaskId)
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasOne(a => a.UploadedByUser)
            .WithMany()
            .HasForeignKey(a => a.UploadedByUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}