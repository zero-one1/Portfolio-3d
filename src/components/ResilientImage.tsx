import React, { useState } from 'react';
import { Compass } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  titleFallback?: string;
  accentHex?: string;
  className?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  titleFallback,
  accentHex = '#D97706',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center p-6 text-center bg-slate-100 ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 35% 35%, ${accentHex}1A, transparent 70%)`,
        }}
      >
        <Compass className="h-8 w-8 mb-3 opacity-80" style={{ color: accentHex }} />
        {titleFallback && (
          <span className="font-display text-sm font-medium text-slate-800">
            {titleFallback}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
