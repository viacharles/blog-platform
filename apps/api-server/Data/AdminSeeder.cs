using Blog.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Blog.Api.Data;

public static class AdminSeeder
{
    public static async Task SeedAsync(IServiceProvider services, IConfiguration configuration, ILogger logger)
    {
        var email = Environment.GetEnvironmentVariable("BLOG_ADMIN_EMAIL") ?? configuration["SeedAdmin:Email"];
        var password = Environment.GetEnvironmentVariable("BLOG_ADMIN_PASSWORD") ?? configuration["SeedAdmin:Password"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogInformation("Skipping admin seed because BLOG_ADMIN_EMAIL or BLOG_ADMIN_PASSWORD is not configured.");
            return;
        }

        var db = services.GetRequiredService<BlogDbContext>();
        var normalizedEmail = email.Trim().ToLowerInvariant();

        if (await db.Users.AnyAsync(user => user.Email == normalizedEmail))
        {
            return;
        }

        var hasher = services.GetRequiredService<PasswordHasher<User>>();
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = normalizedEmail,
            PasswordHash = "",
            CreatedAt = DateTimeOffset.UtcNow
        };
        user.PasswordHash = hasher.HashPassword(user, password);

        db.Users.Add(user);
        await db.SaveChangesAsync();
        logger.LogInformation("Seeded admin user {Email}.", normalizedEmail);
    }
}
