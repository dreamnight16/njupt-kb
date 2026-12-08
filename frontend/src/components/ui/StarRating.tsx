'use client';

import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  maxStars?: number;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
}

const pixelSize = { sm: 12, md: 14, lg: 16 };

export function StarRating({ rating, maxStars = 5, size = 'md', showValue = false }: StarRatingProps) {
  const px = pixelSize[size];
  return (
    <div className="d3-row" style={{ gap: 2 }}>
      <span className="kb-stars" aria-hidden="true">
        {Array.from({ length: maxStars }).map((_, index) => (
          <Star
            key={index}
            style={{
              width: px,
              height: px,
              fill: index < Math.floor(rating) ? 'currentColor' : 'none',
              opacity: index < rating ? 1 : 0.3,
            }}
          />
        ))}
      </span>
      {showValue ? <span className="d3-mono">{rating.toFixed(1)}</span> : null}
    </div>
  );
}
