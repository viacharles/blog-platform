using Blog.Api.DTOs;
using Blog.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/articles")]
public sealed class ArticlesController(ArticleService articleService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ArticleSummaryResponse>>> List()
    {
        return Ok(await articleService.ListAsync());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ArticleResponse>> Get(Guid id)
    {
        var article = await articleService.GetAsync(id);
        return article is null ? NotFound(new { error = "Article not found." }) : Ok(article);
    }

    [HttpPost]
    public async Task<ActionResult<ArticleResponse>> Create([FromBody] ArticleUpsertRequest request)
    {
        var (article, error) = await articleService.CreateAsync(request);
        if (article is null)
        {
            return Conflict(new { error });
        }

        return CreatedAtAction(nameof(Get), new { id = article.Id }, article);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ArticleResponse>> Update(Guid id, [FromBody] ArticleUpsertRequest request)
    {
        var (article, error) = await articleService.UpdateAsync(id, request);
        if (article is null)
        {
            return error == "Article not found."
                ? NotFound(new { error })
                : Conflict(new { error });
        }

        return Ok(article);
    }

    [HttpPost("{id:guid}/publish")]
    public async Task<ActionResult<ArticleResponse>> Publish(Guid id)
    {
        var article = await articleService.PublishAsync(id);
        return article is null ? NotFound(new { error = "Article not found." }) : Ok(article);
    }

    [HttpPost("{id:guid}/unpublish")]
    public async Task<ActionResult<ArticleResponse>> Unpublish(Guid id)
    {
        var article = await articleService.UnpublishAsync(id);
        return article is null ? NotFound(new { error = "Article not found." }) : Ok(article);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deleted = await articleService.DeleteAsync(id);
        return deleted ? NoContent() : NotFound(new { error = "Article not found." });
    }
}

