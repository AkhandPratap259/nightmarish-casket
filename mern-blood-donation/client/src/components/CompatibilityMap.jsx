import { useState } from 'react';
import { BLOOD_GROUPS, GROUP_COLOURS } from '../data/content.js';

// ABO/Rh compatibility map, drawn as an SVG blood-drop constellation.
// Donor group -> recipient groups it can give to.
const DONOR_TO_RECIPIENTS = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+']
};

// Fixed constellation positions (two arcs, drawn in code — no stock art).
const POSITIONS = {
  'O-': [60, 60], 'O+': [180, 40], 'A-': [300, 60], 'A+': [420, 40],
  'B-': [60, 170], 'B+': [180, 190], 'AB-': [300, 170], 'AB+': [420, 190]
};

export default function CompatibilityMap({ onSelect }) {
  const [selected, setSelected] = useState('O-');
  const recipients = DONOR_TO_RECIPIENTS[selected] || [];

  function select(group) {
    setSelected(group);
    onSelect?.(group);
  }

  return (
    <div className="compat-map">
      <svg viewBox="0 0 480 240" role="group" aria-label="Blood group compatibility map. Select a group to see who it can donate to.">
        {recipients.map((r) => (
          <line key={r} x1={POSITIONS[selected][0]} y1={POSITIONS[selected][1]} x2={POSITIONS[r][0]} y2={POSITIONS[r][1]}
            stroke={GROUP_COLOURS[selected]} strokeWidth="2.5" strokeDasharray="6 4" opacity="0.85" />
        ))}
        {BLOOD_GROUPS.map((g) => {
          const [x, y] = POSITIONS[g];
          const isSelected = g === selected;
          const isRecipient = recipients.includes(g);
          return (
            <g key={g} className="compat-node" tabIndex={0} role="button"
              aria-label={`${g} blood group${isSelected ? ', selected' : ''}${isRecipient ? ', can receive from ' + selected : ''}`}
              onClick={() => select(g)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(g); } }}>
              <circle cx={x} cy={y} r={isSelected ? 30 : 24}
                fill={GROUP_COLOURS[g]} opacity={isSelected || isRecipient ? 1 : 0.45}
                stroke="#fff" strokeWidth="3" />
              <text x={x} y={y + 5}>{g}</text>
            </g>
          );
        })}
      </svg>
      <p aria-live="polite">
        <strong>{selected}</strong> can donate to:{' '}
        {recipients.length ? recipients.join(', ') : '—'}
        {selected === 'O-' && ' — the universal donor.'}
        {selected === 'AB+' && ' — the universal recipient receives from everyone.'}
      </p>
      <p className="muted">Tap any group to light up its connections. The hero aurora shifts to match the selected group.</p>
    </div>
  );
}
