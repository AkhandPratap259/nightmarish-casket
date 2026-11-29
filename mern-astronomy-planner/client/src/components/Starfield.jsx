import { useMemo } from 'react';
export default function Starfield({ count = 90, height = 220 }) {
  const stars = useMemo(() => Array.from({ length: count }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 53.3) % 100, r: 0.6 + ((i * 7) % 3) * 0.5, o: 0.35 + ((i * 13) % 10) / 16 })), [count]);
  return (
    <svg className="star-chart" style={{ height }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
      <ellipse cx="50" cy="50" rx="42" ry="16" fill="none" stroke="#22d3ee" strokeOpacity=".5" strokeDasharray="3 3" transform="rotate(-18 50 50)" />
    </svg>
  );
}
