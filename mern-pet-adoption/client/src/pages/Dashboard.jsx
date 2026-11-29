import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import SpeciesChart from '../components/Chart';
import { useAuth } from '../context/AuthContext';

const STAGE_LABELS = {
  submitted: 'Submitted', screening: 'Screening', meet_greet: 'Meet & greet',
  home_check: 'Home check', approved: 'Approved', adopted: 'Adopted',
  rejected: 'Rejected', withdrawn: 'Withdrawn'
};

export default function Dashboard() {
  const { id } = useParams();
  const { user, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { if (!authLoading && !user) navigate('/login'); }, [user, authLoading, navigate]);
  useEffect(() => {
    if (!token) return;
    api.analytics(token, id).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [token, id]);

  if (!user) return null;
  if (loading) return <section className="section"><div className="container"><div className="loading-state" role="status">Loading dashboard…</div></div></section>;
  if (error || !data) return <section className="section"><div className="container"><div className="error-state" role="alert">{error || 'Dashboard unavailable.'}</div></div></section>;

  return (
    <section className="section" aria-labelledby="dash-title">
      <div className="container">
        <p className="eyebrow">Shelter dashboard</p>
        <h1 id="dash-title">{data.shelter.name.toUpperCase()}</h1>
        <p className="lede">{data.shelter.city} · Capacity {data.shelter.capacity} · {data.capacityUsedPct}% full</p>

        <div className="stat-grid" style={{ marginTop: '1.4rem' }}>
          <div className="stat-card"><b>{data.totalPets}</b><span>pets listed</span></div>
          <div className="stat-card"><b>{data.adoptedCount}</b><span>adopted</span></div>
          <div className="stat-card"><b>{data.adoptionRate}%</b><span>adoption rate</span></div>
          <div className="stat-card"><b>{data.avgDaysToAdoption ?? '—'}</b><span>avg days to adoption</span></div>
          <div className="stat-card"><b>{data.availablePets}</b><span>available now</span></div>
          <div className="stat-card"><b>{data.totalApplications}</b><span>applications</span></div>
        </div>

        <div className="panel">
          <h2>CAPACITY BY SPECIES</h2>
          <p className="lede">Live counts from your pet listings. Gold is total, mint is adopted.</p>
          <SpeciesChart data={data.capacityBySpecies} />
        </div>

        <div className="panel">
          <h2>ADOPTION PIPELINE</h2>
          <p className="lede">Applications currently at each stage.</p>
          {Object.keys(data.funnel).length === 0 && <p>No applications yet.</p>}
          {Object.entries(data.funnel).map(([stage, count]) => (
            <div className="funnel-row" key={stage}>
              <span>{STAGE_LABELS[stage] || stage}</span><b>{count}</b>
            </div>
          ))}
        </div>

        <p><Link className="btn btn-ghost" to="/applications">Open the adoption pipeline →</Link></p>
      </div>
    </section>
  );
}
