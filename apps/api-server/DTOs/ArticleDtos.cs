using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Blog.Api.Models;

namespace Blog.Api.DTOs;

public sealed record ArticleUpsertRequest
{
    [Required, RegularExpression("^[a-z0-9]+(?:-[a-z0-9]+)*$"), MaxLength(180)]
    public required string Slug { get; init; }

    [Required, MaxLength(180)]
    public required string Title { get; init; }

    [MaxLength(320)]
    public string Excerpt { get; init; } = "";

    [Url, MaxLength(2048)]
    public string? CoverImageUrl { get; init; }

    [MaxLength(20)]
    public string[] Tags { get; init; } = [];

    [Required]
    public required JsonElement ContentJson { get; init; }

    public ArticleStatus Status { get; init; } = ArticleStatus.Draft;
}

public sealed record ArticleResponse(
    Guid Id,
    string Slug,
    string Title,
    string Excerpt,
    string? CoverImageUrl,
    string[] Tags,
    ArticleStatus Status,
    JsonElement ContentJson,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? PublishedAt);

public sealed record ArticleSummaryResponse(
    Guid Id,
    string Slug,
    string Title,
    string Excerpt,
    string? CoverImageUrl,
    string[] Tags,
    ArticleStatus Status,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? PublishedAt);

