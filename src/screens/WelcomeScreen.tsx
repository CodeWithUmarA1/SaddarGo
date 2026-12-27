import { ArrowRight, RotateCcw } from 'lucide-react';
import { SaddarGoLogo } from '../components/SaddarGoLogo';

interface WelcomeScreenProps {
  visibility: 'active' | 'hidden-back' | 'hidden-forward';
  onGetStarted: () => void;
  onReplaySplash: () => void;
}

export function WelcomeScreen({
  visibility,
  onGetStarted,
  onReplaySplash,
}: WelcomeScreenProps) {
  const layerClass =
    visibility === 'active'
      ? 'is-active'
      : visibility === 'hidden-back'
        ? 'is-hidden-back'
        : 'is-hidden-forward';

  return (
    <section
      className={`sg-screen-layer sg-welcome ${layerClass}`}
      aria-label="Welcome to SaddarGo"
    >
      <header className="sg-welcome-header">
        <SaddarGoLogo size={32} variant="dark" showWordmark wordmarkSize={20} />
        <button
          type="button"
          className="sg-icon-chip"
          onClick={onReplaySplash}
          aria-label="Replay splash screen"
          title="Replay splash"
        >
          <RotateCcw size={15} strokeWidth={2.1} />
        </button>
      </header>

      {/* Pure visual brand artwork — abstract street contours & floating location pin */}
      <div className="sg-welcome-hero" aria-hidden="true">
        <svg
          className="sg-welcome-hero-art"
          viewBox="0 0 368 280"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Soft geometric urban blocks */}
          <rect x="26" y="42" width="76" height="58" rx="14" fill="#EFEAE0" fillOpacity="0.85" />
          <rect x="118" y="24" width="110" height="44" rx="14" fill="#E6EFE9" fillOpacity="0.85" />
          <rect x="246" y="34" width="96" height="68" rx="16" fill="#EFEAE0" fillOpacity="0.72" />
          <rect x="34" y="168" width="92" height="72" rx="16" fill="#E6EFE9" fillOpacity="0.7" />
          <rect x="242" y="176" width="98" height="64" rx="14" fill="#EFEAE0" fillOpacity="0.82" />

          {/* Sweeping cream road grid */}
          <path
            d="M-12 132 C 62 110, 124 166, 188 134 C 248 104, 306 144, 384 114"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M116 -10 C 110 78, 152 138, 134 294"
            stroke="#FFFFFF"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M254 -10 C 266 76, 214 148, 224 294"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Delicate dashed emerald route arc converging to center pin */}
          <path
            d="M66 218 C 112 190, 128 156, 184 126"
            stroke="#0B3D2E"
            strokeOpacity="0.35"
            strokeWidth="2.2"
            strokeDasharray="5 6"
            strokeLinecap="round"
          />
          <path
            d="M184 126 C 232 102, 266 84, 304 66"
            stroke="#9FD142"
            strokeOpacity="0.65"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Subtle radar rings around center */}
          <circle cx="184" cy="124" r="58" stroke="#0B3D2E" strokeOpacity="0.1" strokeWidth="1" />
          <circle cx="184" cy="124" r="88" stroke="#0B3D2E" strokeOpacity="0.06" strokeWidth="1" />

          {/* Endpoint dots */}
          <circle cx="66" cy="218" r="5.5" fill="#0B3D2E" />
          <circle cx="66" cy="218" r="9.5" stroke="#0B3D2E" strokeOpacity="0.2" strokeWidth="1.5" />
          <circle cx="304" cy="66" r="5.5" fill="#C7F26B" stroke="#0B3D2E" strokeWidth="1.8" />
        </svg>

        <span className="sg-hero-beacon" />
        <div className="sg-hero-pin-float">
          <SaddarGoLogo size={46} variant="dark" />
        </div>

        <span className="sg-hero-badge sg-hero-badge--top">
          <span className="sg-live-dot" />
          SaddarGo
        </span>
        <span className="sg-hero-badge sg-hero-badge--bottom">Local · Ready</span>
      </div>

      <div className="sg-welcome-copy">
        <span className="sg-eyebrow">
          <span className="sg-eyebrow-dot" aria-hidden="true" />
          Your neighborhood market
        </span>

        <h1 className="sg-welcome-title">
          Shopping made <em>easier for everyone.</em>
        </h1>

        <p className="sg-welcome-subtitle">
          Get everyday items from Saddar, delivered by available local partners.
          Earn by helping your neighbors.
        </p>

        <div className="sg-welcome-pills" aria-label="SaddarGo features">
          <span className="sg-pill">
            <span className="sg-pill-dot" aria-hidden="true" />
            Local shopping
          </span>
          <span className="sg-pill">
            <span className="sg-pill-dot" aria-hidden="true" />
            Flexible earning
          </span>
          <span className="sg-pill">
            <span className="sg-pill-dot" aria-hidden="true" />
            Easy requests
          </span>
        </div>
      </div>

      <div className="sg-welcome-actions">
        <button type="button" className="sg-btn-primary" onClick={onGetStarted}>
          <span>Get Started</span>
          <span className="sg-btn-primary-badge" aria-hidden="true">
            <ArrowRight size={19} strokeWidth={2.4} />
          </span>
        </button>
        <p className="sg-welcome-note">Interactive demo · No real purchases</p>
      </div>
    </section>
  );
}


