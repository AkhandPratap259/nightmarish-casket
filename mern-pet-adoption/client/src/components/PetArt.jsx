// Code-drawn pet silhouettes in the dark-luxury gold-line style.
// No stock images: each species is a hand-drawn SVG line illustration.
export default function PetArt({ species, size = 120, className = '' }) {
  const common = { width: size, height: size, viewBox: '0 0 120 120', fill: 'none', 'aria-hidden': true, className: `pet-art ${className}` };
  if (species === 'cat') {
    return (
      <svg {...common}>
        <path d="M30 88 Q28 55 45 42 L40 24 L52 36 Q60 30 68 36 L80 24 L75 42 Q92 55 90 88 Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M45 62 Q60 70 75 62" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="50" cy="52" r="2.4" fill="currentColor" />
        <circle cx="70" cy="52" r="2.4" fill="currentColor" />
        <path d="M88 88 Q104 84 104 70" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (species === 'rabbit') {
    return (
      <svg {...common}>
        <ellipse cx="46" cy="26" rx="6" ry="20" stroke="currentColor" strokeWidth="2.5" transform="rotate(-8 46 26)" />
        <ellipse cx="66" cy="26" rx="6" ry="20" stroke="currentColor" strokeWidth="2.5" transform="rotate(8 66 26)" />
        <path d="M28 92 Q24 60 44 50 Q60 42 76 50 Q96 60 92 92 Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="48" cy="64" r="2.4" fill="currentColor" />
        <circle cx="66" cy="64" r="2.4" fill="currentColor" />
        <path d="M54 74 L60 78 L66 74" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (species === 'bird') {
    return (
      <svg {...common}>
        <path d="M60 22 Q78 22 82 38 Q84 48 76 54 L88 60 Q70 62 62 56 Q40 58 34 74 Q32 84 40 88 L78 88 Q84 78 78 66 Q88 60 86 44 Q84 26 60 22 Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="66" cy="36" r="2.6" fill="currentColor" />
        <path d="M80 40 L90 43 L80 46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M46 88 L46 96 M58 88 L58 96" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  // dog (default): front-facing, floppy ears + muzzle so it reads as a dog
  return (
    <svg {...common}>
      <path d="M40 38 Q28 50 32 66 Q35 76 43 68 L46 46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80 38 Q92 50 88 66 Q85 76 77 68 L74 46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="60" cy="50" rx="22" ry="20" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="50" cy="46" r="2.4" fill="currentColor" />
      <circle cx="70" cy="46" r="2.4" fill="currentColor" />
      <ellipse cx="60" cy="60" rx="10" ry="7" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="60" cy="55" r="2.8" fill="currentColor" />
      <path d="M60 58 L60 62 M60 62 Q56 65 53 63 M60 62 Q64 65 67 63" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M34 92 Q32 70 48 66 L72 66 Q88 70 86 92 Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
