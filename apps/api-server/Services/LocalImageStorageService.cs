using Blog.Api.DTOs;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;

namespace Blog.Api.Services;

public sealed class LocalImageStorageService(IWebHostEnvironment environment) : IImageStorageService
{
    private const long MaxBytes = 5 * 1024 * 1024;
    private const int MaxDimension = 500;

    private static readonly ISet<string> AllowedContentTypes = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "image/png",
        "image/jpeg",
        "image/webp"
    };

    public async Task<UploadResponse> SaveAsync(IFormFile file, HttpRequest request, CancellationToken cancellationToken)
    {
        if (file.Length <= 0)
        {
            throw new InvalidOperationException("Uploaded file is empty.");
        }

        if (file.Length > MaxBytes)
        {
            throw new InvalidOperationException("Uploaded file exceeds the 5 MB limit.");
        }

        if (!AllowedContentTypes.Contains(file.ContentType))
        {
            throw new InvalidOperationException("Only image/png, image/jpeg, and image/webp are allowed.");
        }

        var webRoot = environment.WebRootPath;
        if (string.IsNullOrWhiteSpace(webRoot))
        {
            webRoot = Path.Combine(environment.ContentRootPath, "wwwroot");
        }

        var uploadRoot = Path.GetFullPath(Path.Combine(webRoot, "uploads"));
        Directory.CreateDirectory(uploadRoot);

        var fileName = $"{Guid.NewGuid():N}.webp";
        var destination = Path.GetFullPath(Path.Combine(uploadRoot, fileName));

        if (!destination.StartsWith(uploadRoot, StringComparison.Ordinal))
        {
            throw new InvalidOperationException("Invalid upload path.");
        }

        await using var inputStream = file.OpenReadStream();

        using var image = await Image.LoadAsync(inputStream, cancellationToken);
        image.Mutate((context) => context.Resize(new ResizeOptions
        {
            Mode = ResizeMode.Max,
            Size = new Size(MaxDimension, MaxDimension)
        }));

        await using var outputStream = File.Create(destination);
        await image.SaveAsWebpAsync(outputStream, new WebpEncoder
        {
            Quality = 85
        }, cancellationToken);

        var publicPath = $"/uploads/{fileName}";
        var publicUrl = $"{request.Scheme}://{request.Host}{publicPath}";
        return new UploadResponse(publicUrl);
    }
}
