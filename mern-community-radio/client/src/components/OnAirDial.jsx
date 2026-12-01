// A 24-hour radial programme dial. Slots are today's shows
// [{ startMin, endMin, title, genre, colour }]; the needle sits at the
// current time and the on-air segment glows. Pure SVG, drawn from real data.
export default function OnAirDial({ slots = [], now = new Date(), size = 320, label = 'ON AIR' }) {
  const cx = 160, cy = 160, rOuter = 138, rInner = 96;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const angle = (min) => (min / 1440) * Math.PI * 2 - Math.PI / 2;

  function arcPath(startMin, endMin, r1, r2) {
    let len = endMin > startMin ? endMin - startMin : (1440 - startMin) + endMin;
    if (len >= 1440) len = 1439;
    const a0 = angle(startMin);
    const a1 = angle(startMin + len);
    const large = len > 720 ? 1 : 0;
    const p = (r, a) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    return `M ${p(r2, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L ${p(r2, a1)} A ${r2} ${r2} 0 ${large} 0 ${p(r2, a0)} Z`;
  }

  const current = slots.find((s) => {
    const len = s.endMin > s.startMin ? s.endMin - s.startMin : (1440 - s.startMin) + s.endMin;
    const start = s.startMin;
    let elapsed = nowMin - start;
    if (elapsed < 0) elapsed += 1440;
    return elapsed < len;
  });

  const hours = Array.from({ length: 24 }, (_, h) => h);

  return (
    <div className="dial-wrap" role="img" aria-label={`24 hour programme dial. ${current ? `Now on air: ${current.title}.` : 'Nothing on air right now.'}`}>
      <svg className="dial" viewBox="-22 -22 364 364" width={size} height={size} aria-hidden="true">
        <circle cx={cx} cy={cy} r={rOuter + 12} fill="none" stroke="var(--line)" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={rInner - 8} fill="none" stroke="var(--line)" strokeWidth="1" />
        {hours.map((h) => {
          const a = angle(h * 60);
          const major = h % 6 === 0;
          const x1 = cx + (rOuter + 4) * Math.cos(a);
          const y1 = cy + (rOuter + 4) * Math.sin(a);
          const x2 = cx + (rOuter + (major ? 12 : 8)) * Math.cos(a);
          const y2 = cy + (rOuter + (major ? 12 : 8)) * Math.sin(a);
          const tx = cx + (rOuter + 24) * Math.cos(a);
          const ty = cy + (rOuter + 24) * Math.sin(a);
          return (
            <g key={h}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink-soft)" strokeWidth={major ? 2 : 1} />
              {major && (
                <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" className="dial-hour">
                  {String(h).padStart(2, '0')}
                </text>
              )}
            </g>
          );
        })}
        {slots.map((s, i) => {
          const isCurrent = s === current;
          return (
            <path
              key={i}
              d={arcPath(s.startMin, s.endMin, rOuter, rInner)}
              fill={isCurrent ? 'var(--phosphor)' : (s.colour || 'var(--amber)')}
              fillOpacity={isCurrent ? 0.9 : 0.28}
              stroke={isCurrent ? 'var(--phosphor)' : 'var(--line-strong)'}
              strokeWidth="1"
            >
              <title>{`${s.title} — ${s.startLabel}–${s.endLabel}`}</title>
            </path>
          );
        })}
        {/* needle at the current time */}
        <line
          x1={cx} y1={cy}
          x2={cx + (rOuter + 6) * Math.cos(angle(nowMin))}
          y2={cy + (rOuter + 6) * Math.sin(angle(nowMin))}
          stroke="var(--red)" strokeWidth="2.5"
        />
        <circle cx={cx} cy={cy} r="6" fill="var(--red)" />
      </svg>
      <div className="dial-centre">
        <span className="dial-label">{label}</span>
        <span className="dial-now">{current ? current.title : 'OFF AIR'}</span>
        <span className="dial-time">
          {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}
        </span>
        {current && <span className="dial-genre">{current.genre}</span>}
      </div>
    </div>
  );
}
