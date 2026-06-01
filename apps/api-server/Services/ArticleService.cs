using System.Text.Json;
using Blog.Api.Data;
using Blog.Api.DTOs;
using Blog.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Blog.Api.Services;

public sealed class ArticleService(BlogDbContext db)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<IReadOnlyList<ArticleSummaryResponse>> ListAsync()
    {
        return await db.Articles
            .OrderByDescending(article => article.UpdatedAt)
            .Select(article => new ArticleSummaryResponse(
                article.Id,
                article.Slug,
                article.Title,
                article.Excerpt,
                article.CoverImageUrl,
                article.Tags,
                article.Status,
                article.CreatedAt,
                article.UpdatedAt,
                article.PublishedAt))
            .ToListAsync();
    }

    public async Task<IReadOnlyList<ArticleSummaryResponse>> ListPublishedAsync()
    {
        return await db.Articles
            .Where(article => article.Status == ArticleStatus.Published)
            .OrderByDescending(article => article.PublishedAt ?? article.UpdatedAt)
            .Select(article => new ArticleSummaryResponse(
                article.Id,
                article.Slug,
                article.Title,
                article.Excerpt,
                article.CoverImageUrl,
                article.Tags,
                article.Status,
                article.CreatedAt,
                article.UpdatedAt,
                article.PublishedAt))
            .ToListAsync();
    }

    public async Task<ArticleResponse?> GetAsync(Guid id)
    {
        var article = await db.Articles.FindAsync(id);
        return article is null ? null : ToResponse(article);
    }

    public async Task<ArticleResponse?> GetPublishedBySlugAsync(string slug)
    {
        var normalizedSlug = NormalizeSlug(slug);
        var article = await db.Articles
            .FirstOrDefaultAsync(candidate => candidate.Status == ArticleStatus.Published && candidate.Slug == normalizedSlug);

        return article is null ? null : ToResponse(article);
    }

    public async Task<(ArticleResponse? Article, string? Error)> CreateAsync(ArticleUpsertRequest request)
    {
        var slug = NormalizeSlug(request.Slug);
        if (await db.Articles.AnyAsync(article => article.Slug == slug))
        {
            return (null, "Slug is already in use.");
        }

        var now = DateTimeOffset.UtcNow;
        var article = new Article
        {
            Id = Guid.NewGuid(),
            Slug = slug,
            Title = request.Title.Trim(),
            Excerpt = request.Excerpt.Trim(),
            CoverImageUrl = NormalizeOptional(request.CoverImageUrl),
            Tags = NormalizeTags(request.Tags),
            Status = request.Status,
            ContentJson = request.ContentJson.GetRawText(),
            CreatedAt = now,
            UpdatedAt = now,
            PublishedAt = request.Status == ArticleStatus.Published ? now : null
        };

        db.Articles.Add(article);
        await db.SaveChangesAsync();
        return (ToResponse(article), null);
    }

    public async Task<(ArticleResponse? Article, string? Error)> UpdateAsync(Guid id, ArticleUpsertRequest request)
    {
        var article = await db.Articles.FindAsync(id);
        if (article is null)
        {
            return (null, "Article not found.");
        }

        var slug = NormalizeSlug(request.Slug);
        if (await db.Articles.AnyAsync(candidate => candidate.Id != id && candidate.Slug == slug))
        {
            return (null, "Slug is already in use.");
        }

        var wasPublished = article.Status == ArticleStatus.Published;
        var now = DateTimeOffset.UtcNow;
        article.Slug = slug;
        article.Title = request.Title.Trim();
        article.Excerpt = request.Excerpt.Trim();
        article.CoverImageUrl = NormalizeOptional(request.CoverImageUrl);
        article.Tags = NormalizeTags(request.Tags);
        article.Status = request.Status;
        article.ContentJson = request.ContentJson.GetRawText();
        article.UpdatedAt = now;
        article.PublishedAt = request.Status == ArticleStatus.Published
            ? article.PublishedAt ?? now
            : null;

        if (!wasPublished && request.Status == ArticleStatus.Published)
        {
            article.PublishedAt = now;
        }

        await db.SaveChangesAsync();
        return (ToResponse(article), null);
    }

    public async Task<ArticleResponse?> PublishAsync(Guid id)
    {
        var article = await db.Articles.FindAsync(id);
        if (article is null)
        {
            return null;
        }

        article.Status = ArticleStatus.Published;
        article.PublishedAt ??= DateTimeOffset.UtcNow;
        article.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        return ToResponse(article);
    }

    public async Task<ArticleResponse?> UnpublishAsync(Guid id)
    {
        var article = await db.Articles.FindAsync(id);
        if (article is null)
        {
            return null;
        }

        article.Status = ArticleStatus.Draft;
        article.PublishedAt = null;
        article.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        return ToResponse(article);
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var article = await db.Articles.FindAsync(id);
        if (article is null)
        {
            return false;
        }

        db.Articles.Remove(article);
        await db.SaveChangesAsync();
        return true;
    }

    private static string NormalizeSlug(string slug) => slug.Trim().ToLowerInvariant();

    private static string? NormalizeOptional(string? value)
    {
        var trimmed = value?.Trim();
        return string.IsNullOrWhiteSpace(trimmed) ? null : trimmed;
    }

    private static string[] NormalizeTags(IEnumerable<string> tags)
    {
        return tags.Select(tag => tag.Trim())
            .Where(tag => !string.IsNullOrWhiteSpace(tag))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(20)
            .ToArray();
    }

    private static ArticleResponse ToResponse(Article article)
    {
        return new ArticleResponse(
            article.Id,
            article.Slug,
            article.Title,
            article.Excerpt,
            article.CoverImageUrl,
            article.Tags,
            article.Status,
            JsonSerializer.Deserialize<JsonElement>(article.ContentJson, JsonOptions),
            article.CreatedAt,
            article.UpdatedAt,
            article.PublishedAt);
    }
}
