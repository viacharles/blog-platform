using Blog.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Blog.Api.Data;

public sealed class BlogDbContext(DbContextOptions<BlogDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Article> Articles => Set<Article>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(user => user.Id);
            entity.HasIndex(user => user.Email).IsUnique();
            entity.Property(user => user.Email).HasMaxLength(320).IsRequired();
            entity.Property(user => user.PasswordHash).IsRequired();
            entity.Property(user => user.CreatedAt).IsRequired();
        });

        modelBuilder.Entity<Article>(entity =>
        {
            entity.HasKey(article => article.Id);
            entity.HasIndex(article => article.Slug).IsUnique();
            entity.Property(article => article.Slug).HasMaxLength(180).IsRequired();
            entity.Property(article => article.Title).HasMaxLength(180).IsRequired();
            entity.Property(article => article.Excerpt).HasMaxLength(320);
            entity.Property(article => article.CoverImageUrl).HasMaxLength(2048);
            entity.Property(article => article.ContentJson).HasColumnType("jsonb").IsRequired();
            entity.Property(article => article.Status).HasConversion<string>().HasMaxLength(24).IsRequired();
            entity.Property(article => article.Tags).HasColumnType("text[]");
            entity.Property(article => article.CreatedAt).IsRequired();
            entity.Property(article => article.UpdatedAt).IsRequired();
        });
    }
}

