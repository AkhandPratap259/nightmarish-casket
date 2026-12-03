import React from 'react';

// Code-drawn SVG art for an opportunity card, tinted by the
// opportunity's hue. Leaf, book, bowl, paw, heart and pulse motifs
// replace generic stock icons.
export default function OpportunityArt({ hue = 90, cause = 'Community' }) {
  const a = `hsl(${hue} 42% 32%)`;
  const b = `hsl(${hue} 48% 55%)`;
  const c = `hsl(${hue} 60% 82%)`;
  return (
    <svg viewBox="0 0 400 132" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${cause} illustration`}>
      <rect width="400" height="132" fill={c} />
      <circle cx="330" cy="26" r="58" fill={b} opacity="0.55" />
      <circle cx="52" cy="112" r="44" fill={b} opacity="0.4" />
      <path d="M0 100 Q 100 70 200 96 T 400 88 V 132 H 0 Z" fill={a} opacity="0.35" />
      <path d="M0 116 Q 120 92 240 112 T 400 106 V 132 H 0 Z" fill={a} opacity="0.55" />
      {cause === 'Environment' && (
        <g fill={a}>
          <path d="M200 108 C 196 84 184 70 168 64 C 182 60 198 66 206 78 C 214 66 230 60 244 64 C 228 70 216 84 212 108 Z" />
          <rect x="197" y="104" width="6" height="18" rx="3" />
        </g>
      )}
      {cause === 'Education' && (
        <g fill={a}>
          <path d="M170 96 L 200 84 L 230 96 L 200 108 Z" />
          <path d="M176 100 V 112 C 184 117 192 117 200 112 C 208 117 216 117 224 112 V 100 L 200 110 Z" />
        </g>
      )}
      {cause === 'Food' && (
        <g fill="none" stroke={a} strokeWidth="6" strokeLinecap="round">
          <path d="M150 84 H 250" />
          <path d="M164 84 C 164 106 180 114 200 114 C 220 114 236 106 236 84" />
        </g>
      )}
      {cause === 'Animals' && (
        <g fill={a}>
          <circle cx="186" cy="96" r="16" />
          <circle cx="172" cy="80" r="8" />
          <circle cx="200" cy="78" r="8" />
          <circle cx="214" cy="92" r="8" />
        </g>
      )}
      {cause === 'Health' && (
        <g fill="none" stroke={a} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M150 96 H 178 L 190 76 L 206 114 L 216 96 H 250" />
        </g>
      )}
      {cause === 'Community' && (
        <g fill={a}>
          <circle cx="186" cy="82" r="12" />
          <path d="M168 116 C 168 100 182 96 186 96 C 190 96 204 100 204 116 Z" />
          <circle cx="216" cy="86" r="10" />
          <path d="M202 116 C 202 104 210 100 216 100 C 222 100 230 104 230 116 Z" />
        </g>
      )}
    </svg>
  );
}
