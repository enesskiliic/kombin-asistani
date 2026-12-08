// SVG ikonlar ve süslemeler (salt görsel; ekran okuyuculardan gizli).
const svgProps = { 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor' };

export function DiamondIcon({ size = 10, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 10 10" {...svgProps}>
      <path d="M5 0 10 5 5 10 0 5Z" strokeWidth="1.2" />
    </svg>
  );
}

// İnce altın çizgi + ortada eşkenar dörtgen: ── ◇ ──
export function Ornament({ className = '' }) {
  return (
    <div className={`ornament ${className}`} aria-hidden="true">
      <span className="ornament__line" />
      <DiamondIcon />
      <span className="ornament__line" />
    </div>
  );
}

export function CheckIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" {...svgProps}>
      <path d="M3 8.5 6.5 12 13 4.5" strokeWidth="1.8" />
    </svg>
  );
}

// Alt menü ikonları
const NAV_PATHS = {
  sparkles: (
    <>
      <path d="M12 3l1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6z" />
      <path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </>
  ),
  shirt: (
    <path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.1a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.3-2.2z" />
  ),
  plus: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />
    </>
  ),
};

export function NavIcon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...svgProps}>
      {NAV_PATHS[name]}
    </svg>
  );
}
