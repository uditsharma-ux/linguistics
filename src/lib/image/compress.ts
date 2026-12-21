/**
 * Client-side image compression before sending to server.
 * Prevents Vercel function size limits (4.5 MB body limit).
 */

export interface CompressionOptions {
  /** Maximum width in pixels (default: 1200) */
  maxWidth?: number;
  /** Maximum height in pixels (default: 1200) */
  maxHeight?: number;
  /** JPEG quality 0-1 (default: 0.8) */
  quality?: number;
  /** Maximum file size in bytes (default: 5MB) */
  maxSizeBytes?: number;
}

/**
 * Compress a data URL image by resizing and reducing quality.
 * Returns compressed data URL or throws error.
 */
export async function compressImage(
  dataUrl: string,
  options: CompressionOptions = {},
): Promise<string> {
  const {
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.8,
    maxSizeBytes = 5_000_000,
  } = options;

  // Validate input
  if (!dataUrl.startsWith('data:image/')) {
    throw new Error('Invalid image format. Must be a data URL.');
  }

  if (dataUrl.length > maxSizeBytes * 1.5) {
    throw new Error('Image too large even before compression. Please select a smaller image.');
  }

  // Create image element
  const img = new Image();
  const promise = new Promise<string>((resolve, reject) => {
    img.onload = () => {
      try {
        // Calculate new dimensions (maintain aspect ratio)
        let { width, height } = img;
        const ratio = width / height;

        if (width > maxWidth || height > maxHeight) {
          if (ratio > 1) {
            width = maxWidth;
            height = Math.round(maxWidth / ratio);
          } else {
            height = maxHeight;
            width = Math.round(maxHeight * ratio);
          }
        }

        // Render to canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not create canvas context');
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to JPEG with quality setting
        const compressed = canvas.toDataURL('image/jpeg', quality);

        // Check final size
        if (compressed.length > maxSizeBytes * 1.3) {
          // If still too large, reduce quality further
          const reducedQuality = quality * 0.6;
          const recompressed = canvas.toDataURL('image/jpeg', reducedQuality);
          if (recompressed.length <= maxSizeBytes * 1.3) {
            resolve(recompressed);
          } else {
            reject(
              new Error(
                `Image still too large after compression. Try a smaller image or lower resolution.`,
              ),
            );
          }
        } else {
          resolve(compressed);
        }
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });

  return promise;
}

/**
 * Get human-readable file size.
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
