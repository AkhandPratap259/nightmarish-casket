import React, { useEffect, useState } from 'react';

// The community tree: a code-drawn SVG whose leaves grow in on load.
// One leaf per cause, sized by that cause's real verified hours —
// the tree is a portrait of the community's actual work, not decoration.
export default function CommunityTree({ hoursByCause = [] }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGrown(true), 120);
    return () => clearTimeout(t);
  }, []);

  const maxHours = Math.max(1, ...hoursByCause.map((c) => c.hours));
  const leaves = [
    { x: 150, y: 62, angle: -18 },
    { x: 205, y: 48, angle: 8 },
    { x: 255, y: 66, angle: 24 },
    { x: 120, y: 96, angle: -32 },
    { x: 285, y: 100, angle: 30 },
    { x: 175, y: 34, angle: 0 }
  ];

  return (
    <svg
      viewBox="0 0 400 260"
      role="img"
      aria-label="A tree whose leaves represent verified volunteering hours by cause"
      style={{ width: '100%', height: 'auto' }}
    >
      <ellipse cx="200" cy="238" rx="150" ry="12" fill="#dfe8cf" />
      <path
        className="tree-trunk"
        d="M200 238 C 196 200 188 168 172 138 C 162 118 158 100 160 84 M200 238 C 204 196 212 164 228 136 C 238 118 242 100 240 86 M200 238 C 200 206 200 176 200 148"
        fill="none"
        stroke="#5a4632"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {grown && hoursByCause.slice(0, 6).map((c, i) => {
        const leaf = leaves[i % leaves.length];
        const r = 14 + (c.hours / maxHours) * 26;
        return (
          <g key={c.cause} className="tree-leaf" style={{ animationDelay: `${0.35 + i * 0.16}s` }}>
            <title>{`${c.cause} — ${c.hours} verified hours`}</title>
            <ellipse
              cx={leaf.x}
              cy={leaf.y}
              rx={r}
              ry={r * 0.62}
              fill={c.colour}
              transform={`rotate(${leaf.angle} ${leaf.x} ${leaf.y})`}
            />
          </g>
        );
      })}
      {(!grown || hoursByCause.length === 0) && (
        <text x="200" y="120" textAnchor="middle" fontSize="14" fill="#6b7561">
          The first leaves appear once hours are verified.
        </text>
      )}
    </svg>
  );
}
