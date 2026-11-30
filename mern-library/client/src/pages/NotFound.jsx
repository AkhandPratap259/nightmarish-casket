import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page page-404">
      <div className="empty-state empty-state--big">
        <p className="empty-mark">迷</p>
        <h1>404 — this page is not on the shelf</h1>
        <p>The page you asked for was never catalogued, or it has been returned to another library.</p>
        <Link className="btn btn-primary" to="/">Back to the library</Link>
      </div>
    </div>
  );
}
