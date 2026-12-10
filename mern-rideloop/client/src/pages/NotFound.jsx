import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page wrap">
      <div className="empty-state">
        <h1>404 — Wrong turn</h1>
        <p>That page is not on any route we run. The rides are still out there, though.</p>
        <Link className="btn" to="/">Back to the road</Link>
      </div>
    </div>
  );
}
