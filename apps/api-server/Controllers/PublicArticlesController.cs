using Blog.Api.DTOs;
using Blog.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/public/articles")]
public sealed class PublicArticlesController(ArticleService articleService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ArticleSummaryResponse>>> List()
    {
        return Ok(await articleService.ListPublishedAsync());
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<ArticleResponse>> GetBySlug(string slug)
    {
        var article = await articleService.GetPublishedBySlugAsync(slug);
        return article is null ? NotFound(new { error = "Article not found." }) : Ok(article);
    }
}
