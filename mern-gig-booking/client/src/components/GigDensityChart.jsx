import React, { useEffect, useState } from 'react';
import { dashboardApi } from '../api';

// Data-driven visual: weekly gig density drawn from real gig data,
// animated when the counts change.
export default function GigDensityChart() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.density()
      .then(setData)
      .catch(() => setError('Could not load the weekly chart.'));
  }, []);

  useEffect(() => {
    function refresh() {
      dashboardApi.density().then(setData).catch(() => {});
    }
    window.addEventListener('gigdeck:refresh', refresh);
    return () => window.removeEventListener('gigdeck:refresh', refresh);
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Loading the week…</p>;

  const max = Math.max(1, ...data.days.map((d) => d.count));
  return (
    <div>
      <div className="chart" role="img" aria-label={`Gig density this week: ${data.days.map((d) => `${d.label} ${d.count}`).join(', ')}. ${data.total} gigs in total.`}>
        {data.days.map((d) => (
          <div className="chart-bar-wrap" key={d.date}>
            <span className="chart-count">{d.count}</span>
            <div
              className={`chart-bar${d.count === 0 ? ' zero' : ''}`}
              style={{ height: `${Math.max(6, Math.round((d.count / max) * 130))}px` }}
              title={`${d.label}: ${d.count} gig${d.count === 1 ? '' : 's'}`}
            />
            <span className="chart-label">{d.label}</span>
          </div>
        ))}
      </div>
      <p style={{ marginTop: '12px', fontWeight: 700, fontSize: '0.875rem' }}>
        {data.total} gig{data.total === 1 ? '' : 's'} on the board over the next 7 days.
      </p>
    </div>
  );
}
