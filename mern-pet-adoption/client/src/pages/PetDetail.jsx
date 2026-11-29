import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, formatAge } from '../api';
import PetArt from '../components/PetArt';
import Dialog from '../components/Dialog';
import { useAuth } from '../context/AuthContext';

export default function PetDetail() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fav, setFav] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [fosterOpen, setFosterOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [fosterDates, setFosterDates] = useState({ startDate: '', endDate: '' });
  const [formError, setFormError] = useState('');
  const [formOk, setFormOk] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.pet(id).then(setPet).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id]);
  useEffect(() => {
    if (token) api.listFavourites(token).then((f) => setFav(f.some((p) => p._id === id))).catch(() => {});
  }, [token, id]);

  async function toggleFav() {
    if (!token) { navigate('/login'); return; }
    try {
      if (fav) { await api.removeFavourite(token, id); setFav(false); }
      else { await api.addFavourite(token, id); setFav(true); }
    } catch (e) { setError(e.message); }
  }

  async function submitApplication(e) {
    e.preventDefault();
    setFormError(''); setFormOk(''); setBusy(true);
    try {
      await api.createApplication(token, { petId: id, message });
      setFormOk('Application submitted. Track it on My applications.');
      setApplyOpen(false);
      navigate('/applications');
    } catch (err) { setFormError(err.message); }
    finally { setBusy(false); }
  }

  async function submitFoster(e) {
    e.preventDefault();
    setFormError(''); setFormOk(''); setBusy(true);
    try {
      await api.createFoster(token, { petId: id, ...fosterDates, message });
      setFormOk('Foster request sent. The shelter will review it.');
      setFosterOpen(false);
      navigate('/foster');
    } catch (err) { setFormError(err.message); }
    finally { setBusy(false); }
  }

  if (loading) return <section className="section"><div className="container"><div className="loading-state" role="status">Loading pet…</div></div></section>;
  if (error || !pet) return <section className="section"><div className="container"><div className="error-state" role="alert">{error || 'Pet not found.'} <Link to="/browse">Back to browse</Link></div></div></section>;

  const med = pet.medical || {};
  return (
    <section className="section" aria-labelledby="pet-title">
      <div className="container">
        <p><Link to="/browse">← Back to browse</Link></p>
        <div className="detail-grid">
          <div className="detail-art">
            <PetArt species={pet.species} />
            <p><span className="pill pill-peach">{pet.species}</span> <span className="pill pill-mint">{pet.status}</span></p>
          </div>
          <div>
            <p className="eyebrow">{pet.shelter?.name}{pet.shelter?.city ? ` · ${pet.shelter.city}` : ''}</p>
            <h1 id="pet-title">{pet.name.toUpperCase()}</h1>
            <p className="lede">{pet.description}</p>
            <div className="pet-tags">
              <span className="tag">{pet.breed}</span>
              <span className="tag">{formatAge(pet.ageMonths)}</span>
              <span className="tag">{pet.size}</span>
              <span className="tag">{pet.sex}</span>
              <span className="tag">energy {pet.energy}/5</span>
              {(pet.temperament || []).map((t) => <span key={t} className="tag">{t}</span>)}
              {pet.goodWithKids && <span className="tag tag-good">good with kids</span>}
              {pet.goodWithCats && <span className="tag tag-good">good with cats</span>}
              {pet.goodWithDogs && <span className="tag tag-good">good with dogs</span>}
              {pet.needsGarden && <span className="tag">needs a garden</span>}
            </div>

            <h2>MEDICAL &amp; CARE</h2>
            <ul className="medical-list">
              <li><span>Vaccinated</span><span className={med.vaccinated ? 'ok' : 'no'}>{med.vaccinated ? 'Yes' : 'No'}</span></li>
              <li><span>Spayed / neutered</span><span className={med.spayedNeutered ? 'ok' : 'no'}>{med.spayedNeutered ? 'Yes' : 'No'}</span></li>
              <li><span>Microchipped</span><span className={med.microchipped ? 'ok' : 'no'}>{med.microchipped ? 'Yes' : 'No'}</span></li>
              <li><span>Experience needed</span><span>{pet.experienceNeeded}</span></li>
              {med.notes && <li><span>Notes</span><span>{med.notes}</span></li>}
            </ul>

            {formOk && <p className="status status-ok" role="status">{formOk}</p>}
            {formError && <p className="status status-error" role="alert">{formError}</p>}

            <div className="detail-actions">
              {pet.status === 'available' && (
                <>
                  <button type="button" className="btn btn-gold" onClick={() => (user ? setApplyOpen(true) : navigate('/login'))}>Apply to adopt</button>
                  <button type="button" className="btn btn-ghost" onClick={() => (user ? setFosterOpen(true) : navigate('/login'))}>Request foster care</button>
                </>
              )}
              {pet.status !== 'available' && <p>This pet is currently <strong>{pet.status}</strong>.</p>}
              <button type="button" className={`btn btn-ghost fav-btn ${fav ? 'is-fav' : ''}`} aria-pressed={fav} onClick={toggleFav}>
                {fav ? '♥ Saved to favourites' : '♡ Save to favourites'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={applyOpen} title={`Adopt ${pet.name}`} onClose={() => setApplyOpen(false)}>
        <form onSubmit={submitApplication}>
          <p>Your application goes to {pet.shelter?.name}. The shelter moves it through screening, meet &amp; greet, home check and approval — every step is logged.</p>
          <div className="field">
            <label htmlFor="app-message">Tell the shelter about your home (optional)</label>
            <textarea id="app-message" rows="4" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. We live in a house with a garden and work from home." />
          </div>
          {formError && <p className="status status-error" role="alert">{formError}</p>}
          <div className="detail-actions">
            <button type="submit" className="btn btn-gold" disabled={busy}>{busy ? 'Sending…' : 'Submit application'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setApplyOpen(false)}>Cancel</button>
          </div>
        </form>
      </Dialog>

      <Dialog open={fosterOpen} title={`Foster ${pet.name}`} onClose={() => setFosterOpen(false)}>
        <form onSubmit={submitFoster}>
          <p>Foster care is a short stay. The shelter approves your dates before the stay begins.</p>
          <div className="field">
            <label htmlFor="foster-start">Start date</label>
            <input id="foster-start" type="date" required value={fosterDates.startDate} onChange={(e) => setFosterDates({ ...fosterDates, startDate: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="foster-end">End date</label>
            <input id="foster-end" type="date" required value={fosterDates.endDate} onChange={(e) => setFosterDates({ ...fosterDates, endDate: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="foster-message">Message (optional)</label>
            <textarea id="foster-message" rows="3" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. Available over the holidays." />
          </div>
          {formError && <p className="status status-error" role="alert">{formError}</p>}
          <div className="detail-actions">
            <button type="submit" className="btn btn-gold" disabled={busy}>{busy ? 'Sending…' : 'Send foster request'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setFosterOpen(false)}>Cancel</button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
