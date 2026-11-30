// Code-drawn book cover: washi paper, a motif drawn in SVG, the title
// set vertically like a Japanese book spine. No stock imagery.
const MOTIFS = {
  waves: (c) => (
    <g fill="none" stroke={c} strokeWidth="3" opacity="0.85">
      <path d="M10 150 q20 -18 40 0 t40 0 t40 0 t40 0" />
      <path d="M10 175 q20 -18 40 0 t40 0 t40 0 t40 0" />
      <path d="M10 200 q20 -18 40 0 t40 0 t40 0 t40 0" />
    </g>
  ),
  mountain: (c) => (
    <g fill="none" stroke={c} strokeWidth="3" opacity="0.85">
      <path d="M20 210 L80 90 L140 210" />
      <path d="M60 210 L110 120 L170 210" />
      <circle cx="150" cy="70" r="16" fill={c} stroke="none" />
    </g>
  ),
  moon: (c) => (
    <g>
      <circle cx="95" cy="85" r="42" fill="none" stroke={c} strokeWidth="3" />
      <circle cx="110" cy="75" r="34" fill={c} opacity="0.25" />
      <path d="M30 200 h130 M45 220 h100" stroke={c} strokeWidth="3" opacity="0.85" />
    </g>
  ),
  fan: (c) => (
    <g fill="none" stroke={c} strokeWidth="3" opacity="0.85">
      <path d="M95 200 L30 90 M95 200 L65 65 M95 200 L95 55 M95 200 L125 65 M95 200 L160 90" />
      <path d="M30 90 Q95 55 160 90" />
      <path d="M40 120 Q95 92 150 120" />
    </g>
  ),
  plum: (c) => (
    <g fill="none" stroke={c} strokeWidth="3" opacity="0.85">
      <circle cx="95" cy="100" r="10" />
      <circle cx="70" cy="120" r="10" />
      <circle cx="120" cy="120" r="10" />
      <circle cx="80" cy="145" r="10" />
      <circle cx="110" cy="145" r="10" />
      <path d="M95 160 L95 205 M95 180 L60 165 M95 180 L130 165" />
    </g>
  ),
  crane: (c) => (
    <g fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.9">
      <path d="M40 150 Q95 60 150 120" />
      <path d="M150 120 L175 100 M150 120 L168 138" />
      <path d="M95 130 L95 205 M95 160 L60 190 M95 160 L130 190" />
      <circle cx="52" cy="138" r="6" fill={c} stroke="none" />
    </g>
  )
};

export default function BookArt({ book, large = false }) {
  const ink = '#F7F2E7';
  const draw = MOTIFS[book.motif] || MOTIFS.waves;
  // The vertical title must end above the vermilion seal (top edge y=205).
  // textLength condenses long titles to fit instead of clipping them.
  const naturalRun = book.title.length * 11.45;
  const fitTitle = naturalRun > 175;
  return (
    <svg
      viewBox="0 0 190 260"
      role="img"
      aria-label={`Cover of ${book.title} by ${book.author}`}
      className={large ? 'book-art book-art--large' : 'book-art'}
    >
      <rect width="190" height="260" fill={book.coverColor} />
      <rect x="6" y="6" width="178" height="248" fill="none" stroke={ink} strokeWidth="1.5" opacity="0.7" />
      <rect x="12" y="12" width="166" height="236" fill="none" stroke={ink} strokeWidth="0.75" opacity="0.4" />
      {draw(ink)}
      <text
        x="160" y="30" fill={ink} fontSize="19" fontWeight="700"
        style={{ writingMode: 'vertical-rl', fontFamily: "'Bricolage Grotesque', serif", letterSpacing: '1px' }}
        {...(fitTitle ? { textLength: 175, lengthAdjust: 'spacingAndGlyphs' } : {})}
      >
        {book.title}
      </text>
      <text x="22" y="238" fill={ink} fontSize="11" opacity="0.9" style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}>
        {book.author}
      </text>
      <text x="22" y="222" fill={ink} fontSize="10" opacity="0.7" style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}>
        {book.year} · {book.genre}
      </text>
      {/* vermilion seal */}
      <g transform="translate(138 205)">
        <rect width="34" height="34" rx="4" fill="#C73E2C" />
        <text x="17" y="25" textAnchor="middle" fontSize="20" fill="#F7F2E7" fontFamily="serif">栞</text>
      </g>
    </svg>
  );
}
