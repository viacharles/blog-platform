using Blog.Api.DTOs;

namespace Blog.Api.Services;

public interface IImageStorageService
{
    Task<UploadResponse> SaveAsync(IFormFile file, HttpRequest request, CancellationToken cancellationToken);
}

