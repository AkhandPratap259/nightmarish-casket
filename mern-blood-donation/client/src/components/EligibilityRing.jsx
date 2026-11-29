// Eligibility ring: full teal ring when eligible, partial amber ring
// showing the share of the 56-day wait already served when not yet eligible.
export default function EligibilityRing({ eligibility }) {
  if (!eligibility) return null;
  const R = 52;
  const C = 2 * Math.PI * R;
  const fraction = eligibility.eligible ? 1 : Math.max(0.05, 1 - eligibility.daysRemaining / 56);
  return (
    <div className="ring-wrap">
      <svg width="130" height="130" viewBox="0 0 130 130" role="img"
        aria-label={eligibility.eligible ? 'You are eligible to donate' : `Not yet eligible — ${eligibility.daysRemaining} days remaining`}>
        <circle className="ring-bg" cx="65" cy="65" r={R} />
        <circle className={`ring-fg${eligibility.eligible ? '' : ' not-eligible'}`} cx="65" cy="65" r={R}
          strokeDasharray={C} strokeDashoffset={C * (1 - fraction)} />
        <text x="65" y="62" textAnchor="middle" fontSize="22" fontWeight="700" fill="#241a1e">
          {eligibility.eligible ? '✓' : eligibility.daysRemaining + 'd'}
        </text>
        <text x="65" y="82" textAnchor="middle" fontSize="11" fill="#5b4a50">
          {eligibility.eligible ? 'eligible' : 'to wait'}
        </text>
      </svg>
      <div>
        <strong>{eligibility.eligible ? 'You can donate now' : 'Not yet eligible'}</strong>
        {eligibility.nextEligibleDate && !eligibility.eligible && (
          <p className="muted" style={{ margin: '4px 0' }}>
            Next eligible date: {new Date(eligibility.nextEligibleDate).toLocaleDateString('en-GB')}
          </p>
        )}
        {eligibility.reasons?.length > 0 && (
          <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
            {eligibility.reasons.map((r) => <li key={r} className="muted">{r}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}
