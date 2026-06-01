using System.ComponentModel.DataAnnotations;

namespace Blog.Api.DTOs;

public sealed record LoginRequest(
    [Required, EmailAddress, MaxLength(320)] string Email,
    [Required, MinLength(8), MaxLength(200)] string Password);

public sealed record CurrentUserResponse(Guid Id, string Email);

