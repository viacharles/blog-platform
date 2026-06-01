using System.Security.Claims;
using Blog.Api.DTOs;
using Blog.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(AuthService authService) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult<CurrentUserResponse>> Login([FromBody] LoginRequest request)
    {
        var user = await authService.ValidateLoginAsync(request);
        if (user is null)
        {
            return Unauthorized(new { error = "Invalid email or password." });
        }

        await AuthService.SignInAsync(HttpContext, user);
        return Ok(new CurrentUserResponse(user.Id, user.Email));
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await AuthService.SignOutAsync(HttpContext);
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public ActionResult<CurrentUserResponse> Me()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var email = User.FindFirstValue(ClaimTypes.Email);
        if (!Guid.TryParse(id, out var userId) || string.IsNullOrWhiteSpace(email))
        {
            return Unauthorized(new { error = "Invalid session." });
        }

        return Ok(new CurrentUserResponse(userId, email));
    }
}

