namespace Blog.Api.Models;

public sealed class Article
{
    public Guid Id { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public string Excerpt { get; set; } = "";
    public string? CoverImageUrl { get; set; }
    public string[] Tags { get; set; } = [];
    public ArticleStatus Status { get; set; } = ArticleStatus.Draft;
    public required string ContentJson { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset? PublishedAt { get; set; }
}

