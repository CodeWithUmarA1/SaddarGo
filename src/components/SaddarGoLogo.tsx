import type { CSSProperties } from 'react';

interface SaddarGoLogoProps {
  /** Pixel size of the location-pin icon mark */
  size?: number;
  /** Color theme matching its surface */
  variant?: 'dark' | 'light';
  /** Render wordmark beside the icon */
  showWordmark?: boolean;
  /** Custom font size for wordmark */
  wordmarkSize?: number;
  className?: string;
}

/**
 * Original SaddarGo location-pin mark.
 * Combines a sculpted teardrop pin with an inner forward-motion S-route
 * leading to a subtle lime beacon orb.
 */
export function SaddarGoLogo({
  size = 34,
  variant = 'dark',
  showWordmark = false,
  wordmarkSize,
  className = '',
}: SaddarGoLogoProps) {
  const isLight = variant === 'light';
  const pinFill = isLight ? '#FAF8F3' : '#0B3D2E';
  const pinHighlight = isLight ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.16)';
  const routeStroke = isLight ? '#0B3D2E' : '#FAF8F3';
  const originFill = isLight ? '#0B3D2E' : '#FAF8F3';
  const limeOrb = '#C7F26B';
  const orbRing = isLight ? 'rgba(11,61,46,0.14)' : 'rgba(199,242,107,0.28)';

  const computedWordmarkSize = wordmarkSize ?? Math.round(size * 0.62);
  const wordmarkStyle: CSSProperties = {
    fontSize: `${computedWordmarkSize}px`,
  };

  const icon = (
    <span className="sg-logo-mark-wrap" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Sculpted outer pin silhouette */}
        <path
          d="M32 5C19.297 5 9 15.05 9 27.45c0 14.31 17.34 29.02 21.05 31.99a3.1 3.1 0 0 0 3.9 0C37.66 56.47 55 41.76 55 27.45 55 15.05 44.703 5 32 5Z"
          fill={pinFill}
        />
        {/* Subtle upper-crown light sheen */}
        <path
          d="M17.5 23.5c1.8-6.6 7.6-11.6 14.5-11.6 2.8 0 5.4.8 7.6 2.1"
          stroke={pinHighlight}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Dynamic forward S-route sweeping toward destination orb */}
        <path
          d="M22.2 35.8c2.1-5.6 6.2-7.8 10.6-6.2 3 1.1 5.4.2 6.8-2.6"
          stroke={routeStroke}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Origin marker dot */}
        <circle cx="22.2" cy="35.8" r="2.8" fill={originFill} />
        {/* Subtle halo ring around lime beacon */}
        <circle cx="39.8" cy="21.4" r="6.8" fill={orbRing} />
        {/* Subtle lime destination beacon */}
        <circle cx="39.8" cy="21.4" r="4.6" fill={limeOrb} />
      </svg>
    </span>
  );

  if (!showWordmark) {
    return <span className={className}>{icon}</span>;
  }

  return (
    <span className={`sg-brand-lockup ${className}`}>
      {icon}
      <span
        className={`sg-wordmark ${isLight ? 'sg-wordmark--light' : 'sg-wordmark--dark'}`}
        style={wordmarkStyle}
      >
        Saddar<span className="sg-wordmark-accent">Go</span>
      </span>
    </span>
  );
}
