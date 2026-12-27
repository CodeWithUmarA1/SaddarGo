import { useEffect } from 'react';
import { SaddarGoLogo } from '../components/SaddarGoLogo';

interface SplashScreenProps {
  active: boolean;
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 2200;

export function SplashScreen({ active, onComplete }: SplashScreenProps) {
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(onComplete, SPLASH_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [active, onComplete]);

  return (
    <section
      className={`sg-screen-layer sg-splash ${active ? 'is-active' : 'is-hidden-fade'}`}
      aria-label="SaddarGo splash screen"
      onClick={() => {
        if (active) onComplete();
      }}
    >
      {/* Subtle architectural concentric map contours */}
      <svg
        className="sg-splash-topo"
        viewBox="0 0 420 860"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="210" cy="400" r="110" stroke="#C7F26B" strokeWidth="0.9" strokeOpacity="0.35" />
        <circle cx="210" cy="400" r="175" stroke="#FAF8F3" strokeWidth="0.7" strokeOpacity="0.28" />
        <circle cx="210" cy="400" r="245" stroke="#FAF8F3" strokeWidth="0.6" strokeOpacity="0.2" />
        <circle cx="210" cy="400" r="320" stroke="#C7F26B" strokeWidth="0.6" strokeOpacity="0.16" />
        <path
          d="M-30 590 C 90 540, 170 620, 290 560 C 350 530, 410 545, 460 510"
          stroke="#FAF8F3"
          strokeWidth="0.8"
          strokeOpacity="0.24"
          strokeDasharray="4 6"
        />
        <path
          d="M-40 245 C 80 285, 190 190, 310 230 C 370 250, 420 225, 460 210"
          stroke="#C7F26B"
          strokeWidth="0.8"
          strokeOpacity="0.2"
        />
      </svg>

      <div className="sg-splash-top-spacer" aria-hidden="true" />

      <div className="sg-splash-center">
        <div className="sg-splash-halo">
          <span className="sg-splash-ring" aria-hidden="true" />
          <span className="sg-splash-ring sg-splash-ring--delay" aria-hidden="true" />
          <div className="sg-splash-emblem">
            <SaddarGoLogo size={54} variant="light" />
          </div>
        </div>

        <div className="sg-splash-text">
          <h1 className="sg-splash-title">
            Saddar<span>Go</span>
          </h1>
          <p className="sg-splash-tagline">Your neighborhood, in motion</p>
        </div>
      </div>

      <div className="sg-splash-footer">
        <div className="sg-splash-progress-track" aria-hidden="true">
          <div className="sg-splash-progress-fill" />
        </div>
        <span className="sg-splash-hint">Tap to continue</span>
      </div>
    </section>
  );
}
