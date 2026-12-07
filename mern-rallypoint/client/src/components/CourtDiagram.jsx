// Code-drawn pitch diagram: position slots sit on the real shape of the
// sport's court, in Bauhaus geometry. One marker per position slot, so a
// sport with two defenders shows two defender markers.
const VIEW = {
  football5: { viewBox: '0 0 400 260', h: 248, cy: 130 },
  basketball: { viewBox: '0 0 400 220', h: 208, cy: 110 },
  badminton: { viewBox: '0 0 400 200', h: 188, cy: 100 },
  tennis: { viewBox: '0 0 400 200', h: 188, cy: 100 },
  cricket: { viewBox: '0 0 400 200', h: 188, cy: 100 }
};
const COORDS = {
  football5: { GK: [[40, 130]], DF: [[130, 70], [130, 190]], MF: [[200, 130]], FW: [[310, 130]] },
  basketball: { PG: [[80, 110]], SG: [[150, 60]], SF: [[150, 160]], PF: [[250, 110]], C: [[330, 110]] },
  badminton: { P1: [[120, 100]], P2: [[280, 100]] },
  tennis: { P1: [[120, 100]], P2: [[280, 100]] },
  cricket: { BAT: [[100, 60], [100, 150]], WK: [[200, 100]], BOWL: [[300, 60]], ALL: [[300, 150]] }
};
export default function CourtDiagram({ sport, lineup, onSlotClick }) {
  const view = VIEW[sport] || VIEW.football5;
  const coords = COORDS[sport] || COORDS.football5;
  const atPos = {};
  (lineup || []).forEach((l) => { (atPos[l.position] = atPos[l.position] || []).push(l.player); });
  return (
    <svg className="pitch" viewBox={view.viewBox} role="img" aria-label={`${sport} court diagram with team positions`}>
      <rect x="6" y="6" width="388" height={view.h} fill="#fdfbf4" stroke="#1a1712" strokeWidth="3" />
      <line x1="200" y1="6" x2="200" y2={view.h + 6} stroke="#1a1712" strokeWidth="2" />
      <circle cx="200" cy={view.cy} r="34" fill="none" stroke="#d93a1e" strokeWidth="3" />
      <circle cx="200" cy={view.cy} r="5" fill="#2246c8" />
      {Object.entries(coords).flatMap(([pos, spots]) => spots.map(([x, y], i) => {
        const player = (atPos[pos] || [])[i];
        const label = spots.length > 1 ? `${pos} ${i + 1}` : pos;
        return (
          <g key={`${pos}-${i}`} className="pitch-slot" onClick={() => onSlotClick && onSlotClick(pos)} role={onSlotClick ? 'button' : undefined} tabIndex={onSlotClick ? 0 : undefined} onKeyDown={(e) => { if (onSlotClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSlotClick(pos); } }} aria-label={`${label}${player ? `: ${player.name}` : ' (empty)'}`}>
            <circle cx={x} cy={y} r="24" fill={player ? '#f2b705' : '#e9e1cb'} />
            <text x={x} y={y - 1} textAnchor="middle" fontSize="13">{label}</text>
            {player ? <text x={x} y={y + 14} textAnchor="middle" fontSize="10">{String(player.name).split(' ')[0]}</text> : null}
          </g>
        );
      }))}
    </svg>
  );
}
