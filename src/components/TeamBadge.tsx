import { TEAM_ACCENT_STYLES } from '../data/seedData';
import type { TeamAccentKey } from '../types/club';

interface TeamLogoCrestProps {
  name: string;
  shortCode: string;
  accentKey: TeamAccentKey;
  logoDataUrl?: string;
  sizeClass?: string;
}

export function TeamLogoCrest({
  name,
  shortCode,
  accentKey,
  logoDataUrl,
  sizeClass = 'w-16 h-16',
}: TeamLogoCrestProps) {
  const accent = TEAM_ACCENT_STYLES[accentKey] ?? TEAM_ACCENT_STYLES.royal;

  if (logoDataUrl) {
    return (
      <div
        className={`${sizeClass} rounded-xl overflow-hidden border-2 bg-white/95 shadow-md shrink-0 flex items-center justify-center p-1`}
        style={{ borderColor: accent.primaryHex }}
      >
        <img
          src={logoDataUrl}
          alt={`${name} Logo`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded-lg"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} relative shrink-0 flex items-center justify-center`}
      role="img"
      aria-label={`${name} Crest`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
        <defs>
          <linearGradient id={`grad-${accentKey}-${shortCode}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accent.primaryHex} />
            <stop offset="100%" stopColor={accent.secondaryHex} />
          </linearGradient>
        </defs>
        <path
          d="M50 4 L90 20 L84 64 C80 82 65 92 50 97 C35 92 20 82 16 64 L10 20 Z"
          fill={`url(#grad-${accentKey}-${shortCode})`}
          stroke="#FACC15"
          strokeWidth="3.5"
        />
        <path
          d="M50 13 L81 26 L76 61 C73 75 61 84 50 88 C39 84 27 75 24 61 L19 26 Z"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />
        {/* Subtle crossed stumps */}
        <line x1="36" y1="74" x2="64" y2="28" stroke="rgba(250,204,21,0.24)" strokeWidth="3" strokeLinecap="round" />
        <line x1="64" y1="74" x2="36" y2="28" stroke="rgba(250,204,21,0.24)" strokeWidth="3" strokeLinecap="round" />
        <text
          x="50"
          y="58"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Oswald, sans-serif"
          fontWeight="700"
          fontSize={shortCode.length >= 4 ? '21' : shortCode.length === 3 ? '24' : '29'}
          letterSpacing="1"
        >
          {shortCode}
        </text>
      </svg>
    </div>
  );
}

interface TeamJerseyPreviewProps {
  name: string;
  shortCode: string;
  accentKey: TeamAccentKey;
  jerseyDataUrl?: string;
  sampleNumber?: string;
  compact?: boolean;
}

export function TeamJerseyPreview({
  name,
  shortCode,
  accentKey,
  jerseyDataUrl,
  sampleNumber = '45',
  compact = false,
}: TeamJerseyPreviewProps) {
  const accent = TEAM_ACCENT_STYLES[accentKey] ?? TEAM_ACCENT_STYLES.royal;

  if (jerseyDataUrl) {
    return (
      <div
        className={`relative rounded-lg overflow-hidden border bg-slate-950/60 flex items-center justify-center ${
          compact ? 'w-16 h-20 p-1' : 'w-full h-64 p-3'
        }`}
        style={{ borderColor: `${accent.primaryHex}88` }}
      >
        <img
          src={jerseyDataUrl}
          alt={`${name} Official Jersey`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center rounded-lg border bg-slate-950/45 ${
        compact ? 'w-16 h-20 p-1.5' : 'w-full h-64 p-5'
      }`}
      style={{ borderColor: `${accent.primaryHex}66` }}
      role="img"
      aria-label={`${name} Jersey Design Preview`}
    >
      <svg viewBox="0 0 180 200" className="w-full h-full drop-shadow-lg">
        <defs>
          <linearGradient id={`jersey-${accentKey}-${shortCode}-${compact ? 'sm' : 'lg'}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accent.primaryHex} />
            <stop offset="100%" stopColor={accent.secondaryHex} />
          </linearGradient>
        </defs>
        {/* Jersey silhouette */}
        <path
          d="M58 14 L18 36 L6 84 L38 96 L46 66 L46 184 L134 184 L134 66 L142 96 L174 84 L162 36 L122 14 C112 28 98 34 90 34 C82 34 68 28 58 14 Z"
          fill={`url(#jersey-${accentKey}-${shortCode}-${compact ? 'sm' : 'lg'})`}
          stroke="#FACC15"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Athletic chest chevron */}
        <path
          d="M46 66 L90 96 L134 66 L134 86 L90 116 L46 86 Z"
          fill="rgba(250,204,21,0.22)"
        />
        {/* Collar trim */}
        <path
          d="M58 14 C68 30 82 38 90 38 C98 38 112 30 122 14"
          fill="none"
          stroke="#FACC15"
          strokeWidth="4.5"
        />
        {/* Short code */}
        <text
          x="90"
          y="74"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Oswald, sans-serif"
          fontWeight="700"
          fontSize="16"
          letterSpacing="2"
        >
          {shortCode}
        </text>
        {/* Jersey number */}
        <text
          x="90"
          y="148"
          textAnchor="middle"
          fill="#FACC15"
          fontFamily="Oswald, sans-serif"
          fontWeight="700"
          fontSize={sampleNumber.length >= 3 ? '40' : '48'}
        >
          {sampleNumber}
        </text>
      </svg>
    </div>
  );
}
