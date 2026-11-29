import { Link } from 'react-router-dom';
import PetArt from './PetArt';
import { formatAge } from '../api';

const PASTELS = ['pill-pink', 'pill-mint', 'pill-lavender', 'pill-peach'];

export default function PetCard({ pet, score, fav, onToggleFav, index = 0 }) {
  const tags = [...(pet.temperament || []).slice(0, 3)];
  return (
    <article className="pet-card" style={{ '--i': index }}>
      <Link to={`/pets/${pet._id}`} className="pet-card-art" aria-label={`View ${pet.name}, a ${pet.breed}`}>
        <span className="pet-card-frame" aria-hidden="true"><PetArt species={pet.species} size={132} /></span>
        <span className={`pill ${PASTELS[index % PASTELS.length]}`}>{pet.species}</span>
        {score !== undefined && score !== null && (
          <span className="match-chip" title="Compatibility match score">MATCH {score}</span>
        )}
      </Link>
      <div className="pet-card-body">
        <div className="pet-card-head">
          <h3><Link to={`/pets/${pet._id}`}>{pet.name}</Link></h3>
          <span className="pet-age">{formatAge(pet.ageMonths)} · {pet.size}</span>
        </div>
        <p className="pet-breed">{pet.breed} · {pet.sex}</p>
        <p className="pet-shelter">{pet.shelter?.name}{pet.shelter?.city ? ` · ${pet.shelter.city}` : ''}</p>
        <div className="pet-tags">
          {tags.map((t) => <span key={t} className="tag">{t}</span>)}
          {pet.goodWithKids && <span className="tag tag-good">good with kids</span>}
        </div>
        <div className="pet-card-foot">
          <Link className="btn btn-gold btn-sm" to={`/pets/${pet._id}`}>Meet {pet.name}</Link>
          {onToggleFav && (
            <button
              type="button"
              className={`btn btn-ghost btn-sm fav-btn ${fav ? 'is-fav' : ''}`}
              onClick={() => onToggleFav(pet)}
              aria-pressed={fav}
              aria-label={fav ? `Remove ${pet.name} from favourites` : `Save ${pet.name} to favourites`}
            >
              <span aria-hidden="true">{fav ? '♥' : '♡'}</span> {fav ? 'Saved' : 'Save'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
