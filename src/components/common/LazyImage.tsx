import React, { useState } from 'react';

interface LazyImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Load immediately with high priority (LCP images). Default: lazy. */
  priority?: boolean;
  className?: string;
  wrapperClassName?: string;
}

/**
 * Image with a skeleton placeholder. The wrapper reserves the aspect ratio
 * up front (width/height) so loading never shifts layout.
 */
export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  width,
  height,
  priority = false,
  className = '',
  wrapperClassName = '',
}) => {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-charcoal-medium ${wrapperClassName}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {!loaded && (
        <div
          data-testid="image-skeleton"
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-charcoal-medium"
        />
      )}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        {...(priority ? { fetchPriority: 'high' as const } : {})}
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
};

export default LazyImage;
