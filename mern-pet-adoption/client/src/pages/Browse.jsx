import { useEffect, useState } from 'react';
import { api } from '../api';
import PetCard from '../components/PetCard';
import PetArt from '../components/PetArt';
import { useAuth } from '../context/AuthContext';

const EMPTY = { species: '', size: '', age: '', temperament: '', goodWithKids: false, goodWithCats: false, goodWithDogs: false, search: '' };

export default function Browse() {
  const { user, token } = useAuth();
  const [pets, setPets] = useState([]);
  const [favs, setFavs] = useState([]);
  const [filters, setFilters] = useState(EMPTY);
  const [showFavsOnly, setShowFavsOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load(nextFilters = filters) {
    setLoading(true);
    const params = { ...nextFilters };
    ['goodWithKids', 'goodWithCats', 'goodWithDogs'].forEach((k) => { if (!params[k]) delete params[k]; });
    api.listPets(params)
      .then(setPets)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => {
    if (token) api.listFavourites(token).then(setFavs).catch(() => {});
    else setFavs([]);
  }, [token]);

  function setFilter(key, value) {
    const next = { ...filters, [key]: value };
    setFilters(next);
    load(next);
  }

  async function toggleFav(pet) {
    if (!token) return;
    const isFav = favs.some((f) => f._id === pet._id);
    try {
      if (isFav) { await api.removeFavourite(token, pet._id); setFavs(favs.filter((f) => f._id !== pet._id)); }
      else { await api.addFavourite(token, pet._id); setFavs([...favs, pet]); }
    } catch (e) { setError(e.message); }
  }

  const visible = showFavsOnly ? pets.filter((p) => favs.some((f) => f._id === p._id)) : pets;

  return (
    <section className="section" aria-labelledby="browse-title">
      <div className="container">
        <p className="eyebrow">Browse pets</p>
        <h1 id="browse-title">EVERY PET, FILTERED YOUR WAY</h1>
        <p className="lede">Filter by species, size, age, temperament and who they get along with. Favourites are saved to your account.</p>

        <form className="filter-bar" onSubmit={(e) => e.preventDefault()} aria-label="Filter pets">
          <div className="field">
            <label htmlFor="f-search">Search by name</label>
            <input id="f-search" type="search" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} placeholder="e.g. Bruno" />
          </div>
          <div className="field">
            <label htmlFor="f-species">Species</label>
            <select id="f-species" value={filters.species} onChange={(e) => setFilter('species', e.target.value)}>
              <option value="">Any species</option>
              <option value="dog">Dog</option><option value="cat">Cat</option>
              <option value="rabbit">Rabbit</option><option value="bird">Bird</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-size">Size</label>
            <select id="f-size" value={filters.size} onChange={(e) => setFilter('size', e.target.value)}>
              <option value="">Any size</option>
              <option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-age">Age</label>
            <select id="f-age" value={filters.age} onChange={(e) => setFilter('age', e.target.value)}>
              <option value="">Any age</option>
              <option value="puppy">Puppy / kitten</option><option value="young">Young</option>
              <option value="adult">Adult</option><option value="senior">Senior</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-temp">Temperament</label>
            <select id="f-temp" value={filters.temperament} onChange={(e) => setFilter('temperament', e.target.value)}>
              <option value="">Any temperament</option>
              <option value="playful">Playful</option><option value="calm">Calm</option>
              <option value="gentle">Gentle</option><option value="curious">Curious</option>
              <option value="loyal">Loyal</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-kids">Good with</label>
            <select id="f-kids" value={filters.goodWithKids ? 'kids' : filters.goodWithCats ? 'cats' : filters.goodWithDogs ? 'dogs' : ''} onChange={(e) => {
              const v = e.target.value;
              const next = { ...filters, goodWithKids: v === 'kids', goodWithCats: v === 'cats', goodWithDogs: v === 'dogs' };
              setFilters(next); load(next);
            }}>
              <option value="">Anyone</option>
              <option value="kids">Kids</option><option value="cats">Cats</option><option value="dogs">Dogs</option>
            </select>
          </div>
          {user && (
            <button type="button" className="btn btn-ghost" aria-pressed={showFavsOnly} onClick={() => setShowFavsOnly(!showFavsOnly)}>
              {showFavsOnly ? 'Show all pets' : `Favourites only (${favs.length})`}
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={() => { setFilters(EMPTY); load(EMPTY); }}>Clear filters</button>
        </form>

        <p aria-live="polite">{loading ? 'Loading pets…' : `${visible.length} pet${visible.length === 1 ? '' : 's'} found`}</p>
        {error && <p className="status status-error" role="alert">{error}</p>}
        {loading && <div className="loading-state" role="status">Loading pets…</div>}
        {!loading && !visible.length && (
          <div className="empty-state"><PetArt species="dog" size={90} /><p>No pets match these filters yet. Try clearing a filter.</p></div>
        )}
        <div className="masonry">
          {visible.map((pet, i) => (
            <PetCard key={pet._id} pet={pet} index={i} fav={favs.some((f) => f._id === pet._id)} onToggleFav={user ? toggleFav : null} />
          ))}
        </div>
        {!user && <p style={{ marginTop: '1.2rem' }}>Sign in to save favourites and apply to adopt.</p>}
      </div>
    </section>
  );
}
