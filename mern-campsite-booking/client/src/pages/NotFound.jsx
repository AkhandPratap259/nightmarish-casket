import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page wrap">
      <div className="empty-state">
        <h1>404 — Lost in the dark</h1>
        <p>That page is not on any map we have. The campsites are still out there, though.</p>
        <Link className="btn" to="/">Back under the stars</Link>
      </div>
    </div>
  );
}
