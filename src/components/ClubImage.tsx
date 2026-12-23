import { useState } from 'react';
import { Shield } from 'lucide-react';

interface ClubImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ClubImage({ src, alt, className = '', fallbackLabel }: ClubImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-navy-blue via-light-primary-container to-royal-blue/80 text-golden-yellow p-2 text-center select-none ${className}`}
      >
        <Shield className="w-7 h-7 opacity-90 shrink-0" aria-hidden="true" />
        {fallbackLabel && (
          <span className="mt-1 font-label text-label-sm text-on-navy-blue leading-tight line-clamp-2">
            {fallbackLabel}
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
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
