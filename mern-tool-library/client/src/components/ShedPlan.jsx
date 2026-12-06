import React from 'react';
import { Link } from 'react-router-dom';
// Static blueprint shed plan: the same 8 zones and live tool x/y as the old
// canvas, redrawn as a fixed technical drawing. No pan, no zoom, no drag —
// tap a tool dot (or its label) to open the tool.
const ZONES = [
  { name: 'Power Tools', x: 4, y: 4, w: 40, h: 34 }, { name: 'Garden', x: 56, y: 4, w: 40, h: 34 },
  { name: 'Kitchen', x: 4, y: 46, w: 30, h: 34 }, { name: 'Electronics', x: 38, y: 46, w: 26, h: 34 },
  { name: 'Cleaning', x: 68, y: 46, w: 28, h: 34 }, { name: 'DIY', x: 4, y: 84, w: 30, h: 12 },
  { name: 'Sewing', x: 38, y: 84, w: 26, h: 12 }, { name: 'Outdoor', x: 68, y: 84, w: 28, h: 12 }
];
export default function ShedPlan({ tools }) {
  return (
    <div className="plan-wrap" role="region" aria-label="Shed floor plan — blueprint drawing">
      <div className="plan-head"><span>DWG. SHED-01 · FLOOR PLAN</span><span>SCALE 1:50 · GRID 5 UNITS</span></div>
      <svg className="plan-svg" viewBox="-4 0 108 108" role="img" aria-label="Blueprint floor plan of the tool shed with tool positions">
        <defs>
          <pattern id="bp-grid" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M 5 0 L 0 0 0 5" fill="none" className="grid-line" />
          </pattern>
        </defs>
        <rect x="1" y="7" width="98" height="98" fill="url(#bp-grid)" />
        {/* Dimension lines: top edge, 0–100 */}
        <line x1="4" y1="3" x2="96" y2="3" className="dim-line" />
        <line x1="4" y1="1.5" x2="4" y2="4.5" className="dim-line" />
        <line x1="96" y1="1.5" x2="96" y2="4.5" className="dim-line" />
        <text x="50" y="2.4" textAnchor="middle" className="dim-text">0 — 100</text>
        {/* Left edge dimension line */}
        <line x1="-1" y1="7" x2="-1" y2="105" className="dim-line" />
        <text x="-2.8" y="56" textAnchor="middle" className="dim-text" transform="rotate(-90 -2.8 56)">0 — 100</text>
        <rect x="1" y="7" width="98" height="98" className="plan-border" />
        {ZONES.map(z => (
          <g key={z.name} transform={`translate(0 7)`}>
            <rect x={z.x} y={z.y} width={z.w} height={z.h} className="zone" />
            <text x={z.x + 2} y={z.y + 6} className="zone-label">{z.name.toUpperCase()}</text>
          </g>
        ))}
        {tools.map(t => (
          <g key={t._id} transform={`translate(${t.x || 50} ${Number(t.y || 50) + 7})`}>
            <title>{t.name} — {t.status}</title>
            <circle r="2.4" className={`tool-dot ${t.status}`} />
            <Link to={`/tools/${t._id}`} aria-label={`${t.name} — ${t.status}`}>
              <text y="-3.6" textAnchor="middle" className="tool-dot-label">{t.name.toUpperCase()}</text>
            </Link>
          </g>
        ))}
      </svg>
      <div className="plan-legend" aria-label="Legend">
        <span><i className="lg-avail" />Available</span>
        <span><i className="lg-borr" />Borrowed</span>
        <span><i className="lg-maint" />Maintenance</span>
      </div>
    </div>
  );
}
