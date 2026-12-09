// The moon tonight, drawn as SVG from the real phase (0 = new, 0.5 = full).
// The terminator is an elliptical arc whose bulge flips at the quarters.
export default function MoonIcon({ phase = 0, size = 64, label }) {
  const R = 50;
  const cx = 60;
  const cy = 60;
  const rx = Math.abs(Math.cos(2 * Math.PI * phase)) * R;
  let d;
  if (phase <= 0.5) {
    const sweep = phase < 0.25 ? 0 : 1;
    d = `M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} A ${rx.toFixed(2)} ${R} 0 0 ${sweep} ${cx} ${cy - R} Z`;
  } else {
    const sweep = phase < 0.75 ? 0 : 1;
    d = `M ${cx} ${cy - R} A ${R} ${R} 0 0 0 ${cx} ${cy + R} A ${rx.toFixed(2)} ${R} 0 0 ${sweep} ${cx} ${cy - R} Z`;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label || `Moon phase ${Math.round(phase * 100)} percent through its cycle`}>
      <circle cx={cx} cy={cy} r={R} fill="#0a1024" stroke="#7dd8ff" strokeWidth="2" />
      <path d={d} fill="#ffd166" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(232,241,255,0.35)" strokeWidth="1" />
    </svg>
  );
}
