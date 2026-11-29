import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import PetCard from '../components/PetCard';
import PetArt from '../components/PetArt';
import { useAuth } from '../context/AuthContext';

const QUESTIONS = [
  { key: 'homeType', label: 'Where do you live?', options: [
    ['apartment', 'Apartment'], ['house_small', 'Small house'], ['house_large', 'Large house'], ['farm', 'Farm / acreage']] },
  { key: 'activityLevel', label: 'How active is your lifestyle? (1 calm — 5 very active)', options: [
    ['1', '1 — Quiet days'], ['2', '2'], ['3', '3 — Balanced'], ['4', '4'], ['5', '5 — Always moving']] },
  { key: 'experience', label: 'Your experience with pets?', options: [
    ['none', 'First pet'], ['some', 'Had pets before'], ['experienced', 'Experienced owner']] },
  { key: 'hoursAway', label: 'How many hours is the home empty on a typical day?', options: [
    ['0_4', '0–4 hours'], ['4_8', '4–8 hours'], ['8_plus', 'More than 8 hours']] },
  { key: 'otherPets', label: 'Other pets at home?', options: [
    ['none', 'None'], ['dogs', 'Dog(s)'], ['cats', 'Cat(s)'], ['both', 'Dogs and cats']] },
  { key: 'children', label: 'Children at home?', options: [
    ['none', 'None'], ['young', 'Young children'], ['older', 'Older children']] },
  { key: 'sizePref', label: 'Preferred size?', options: [
    ['small', 'Small'], ['medium', 'Medium'], ['large', 'Large'], ['any', 'No preference']] },
  { key: 'agePref', label: 'Preferred age?', options: [
    ['puppy', 'Puppy / kitten'], ['young', 'Young'], ['adult', 'Adult'], ['senior', 'Senior'], ['any', 'No preference']] },
  { key: 'speciesPref', label: 'Preferred species?', options: [
    ['dog', 'Dog'], ['cat', 'Cat'], ['rabbit', 'Rabbit'], ['bird', 'Bird'], ['any', 'No preference']] }
];

export default function MatchQuiz() {
  const { user, token, loading } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [openFactor, setOpenFactor] = useState(null);

  useEffect(() => {
    if (!loading && !user) navigate('/login');
  }, [user, loading, navigate]);

  const q = QUESTIONS[step];
  const chosen = answers[q.key];

  function pick(value) { setAnswers({ ...answers, [q.key]: value }); }

  async function finish() {
    setBusy(true); setError('');
    try {
      const body = { ...answers, activityLevel: Number(answers.activityLevel) };
      await api.submitQuiz(token, body);
      const data = await api.scoredPets(token);
      setResults(data.results);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  function next() {
    if (step < QUESTIONS.length - 1) setStep(step + 1);
    else finish();
  }

  if (!user) return null;

  if (results) {
    return (
      <section className="section" aria-labelledby="match-title">
        <div className="container">
          <p className="eyebrow">Your matches</p>
          <h1 id="match-title">SCORED, FACTOR BY FACTOR</h1>
          <p className="lede">Every pet is scored 0–100 against your answers. Open a pet's breakdown to see exactly why it scored that way — scores recompute whenever your quiz or a pet's profile changes.</p>
          {error && <p className="status status-error" role="alert">{error}</p>}
          {!results.length && <div className="empty-state"><PetArt species="dog" size={90} /><p>No available pets match your species preference right now.</p></div>}
          <div className="masonry">
            {results.map(({ pet, score, factors }, i) => (
              <div key={pet._id}>
                <PetCard pet={pet} score={score} index={i} />
                <button
                  type="button" className="btn btn-ghost btn-sm" style={{ marginTop: '0.6rem', width: '100%' }}
                  aria-expanded={openFactor === pet._id}
                  onClick={() => setOpenFactor(openFactor === pet._id ? null : pet._id)}
                >
                  {openFactor === pet._id ? 'Hide score breakdown' : 'Why this score?'}
                </button>
                {openFactor === pet._id && (
                  <div className="panel" style={{ marginTop: '0.6rem' }} aria-live="polite">
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'baseline' }}>
                      <span className="score-big">{score}</span><span>/ 100 for {pet.name}</span>
                    </div>
                    <div className="score-bar" aria-hidden="true"><div className="score-fill" style={{ '--w': `${score}%` }} /></div>
                    {factors.map((f) => (
                      <div className="factor-row" key={f.key}>
                        <span>{f.label}</span>
                        <div className="score-bar" aria-hidden="true"><div className="score-fill" style={{ '--w': `${Math.round((f.score / f.max) * 100)}%` }} /></div>
                        <span className="score-num">{f.score}/{f.max}</span>
                        <span className="factor-note">{f.note}</span>
                      </div>
                    ))}
                    <p style={{ marginTop: '0.8rem' }}><Link className="btn btn-gold btn-sm" to={`/pets/${pet._id}`}>Meet {pet.name}</Link></p>
                  </div>
                )}
              </div>
            ))}
          </div>
          <p style={{ marginTop: '1.4rem' }}><button type="button" className="btn btn-ghost" onClick={() => { setResults(null); setStep(0); setAnswers({}); }}>Retake the quiz</button></p>
        </div>
      </section>
    );
  }

  return (
    <section className="section" aria-labelledby="quiz-title">
      <div className="container">
        <div className="form-card" style={{ marginInline: 'auto' }}>
          <p className="eyebrow">Match quiz</p>
          <h1 id="quiz-title">FIND MY MATCH</h1>
          <p className="quiz-step" aria-live="polite">QUESTION {step + 1} OF {QUESTIONS.length}</p>
          <div className="score-bar" aria-hidden="true"><div className="score-fill" style={{ '--w': `${Math.round(((step) / QUESTIONS.length) * 100)}%` }} /></div>
          <fieldset style={{ border: 0, padding: 0, margin: '1.2rem 0' }}>
            <legend style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '0.8rem' }}>{q.label}</legend>
            <div className="radio-row" role="radiogroup" aria-label={q.label}>
              {q.options.map(([value, label]) => (
                <label key={value} className="radio-pill">
                  <input type="radio" name={q.key} value={value} checked={chosen === value} onChange={() => pick(value)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p className="status status-error" role="alert">{error}</p>}
          <div className="detail-actions">
            <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
            <button type="button" className="btn btn-gold" disabled={!chosen || busy} onClick={next}>
              {busy ? 'Scoring…' : step === QUESTIONS.length - 1 ? 'See my matches' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
