import React, { useEffect, useState } from 'react';

interface TransparentSpriteProps {
  src: string;
  className?: string;
  alt?: string;
}

const processedSpriteCache = new Map<string, string>();

function isCrossOriginUrl(src: string): boolean {
  if (!src || src.startsWith('data:') || src.startsWith('blob:')) {
    return false;
  }
  try {
    const resolved = new URL(src, window.location.href);
    return resolved.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function withRetryParam(src: string, attempt: number): string {
  if (attempt <= 0 || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }
  const sep = src.includes('?') ? '&' : '?';
  return `${src}${sep}_retry=${attempt}`;
}

export function TransparentSprite({ src, className, alt = "Sprite" }: TransparentSpriteProps) {
  const [processedSrc, setProcessedSrc] = useState<string>(() => processedSpriteCache.get(src) ?? src);
  const [imgRetry, setImgRetry] = useState(0);

  useEffect(() => {
    setImgRetry(0);

    if (!src || src.startsWith('data:') || src.startsWith('blob:')) {
      setProcessedSrc(src);
      return;
    }

    const cached = processedSpriteCache.get(src);
    if (cached) {
      setProcessedSrc(cached);
      return;
    }

    setProcessedSrc(src);

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const loadAndProcess = (attempt: number) => {
      const img = new Image();
      if (isCrossOriginUrl(src)) {
        img.crossOrigin = "anonymous";
      }

      img.onload = () => {
        if (cancelled) return;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        if (canvas.width === 0 || canvas.height === 0) return;

        ctx.drawImage(img, 0, 0);

        try {
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;

          // If corner pixels are already transparent, use the original asset directly
          // instead of stripping light/grey pixels or re-encoding a large base64 data URL.
          const cornerOffsets = [
            0,
            (canvas.width - 1) * 4,
            (canvas.height - 1) * canvas.width * 4,
            ((canvas.height - 1) * canvas.width + (canvas.width - 1)) * 4,
          ];
          const alreadyTransparent = cornerOffsets.every((idx) => data[idx + 3] < 10);
          if (alreadyTransparent) {
            const resolvedUrl = withRetryParam(src, attempt);
            processedSpriteCache.set(src, resolvedUrl);
            setProcessedSrc(resolvedUrl);
            return;
          }

          // Simple background removal logic
          // Targeting white/grey checkerboard patterns usually found in some asset previews
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // If the pixel is close to white (255) or the light grey (usually around 204 or 239)
            const isWhite = r > 240 && g > 240 && b > 240;
            const isGrey = r > 190 && r < 225 && g > 190 && g < 225 && b > 190 && b < 225 && Math.abs(r - g) < 10 && Math.abs(g - b) < 10;

            if (isWhite || isGrey) {
              data[i + 3] = 0; // Set alpha to 0
            }
          }

          ctx.putImageData(imageData, 0, 0);
          const dataUrl = canvas.toDataURL();
          processedSpriteCache.set(src, dataUrl);
          setProcessedSrc(dataUrl);
        } catch {
          console.warn("Could not process image for transparency (likely CORS):", src);
        }
      };

      img.onerror = () => {
        if (cancelled) return;
        if (attempt < 2) {
          retryTimer = setTimeout(() => loadAndProcess(attempt + 1), (attempt + 1) * 300);
        }
      };

      img.src = withRetryParam(src, attempt);
    };

    loadAndProcess(0);

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [src]);

  const handleImgError = () => {
    if (imgRetry < 2 && !processedSrc.startsWith('data:') && !processedSrc.startsWith('blob:')) {
      const nextRetry = imgRetry + 1;
      setImgRetry(nextRetry);
      setTimeout(() => {
        setProcessedSrc(withRetryParam(src, nextRetry));
      }, nextRetry * 300);
    }
  };

  return (
    <img
      src={processedSrc}
      className={className}
      alt={alt}
      onError={handleImgError}
    />
  );
}
