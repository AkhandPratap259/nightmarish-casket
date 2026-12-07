import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page">
      <div className="wrap notfound">
        <span className="eyebrow">Off the pitch</span>
        <h1><span className="riso" data-text="404">404</span></h1>
        <p style={{ fontSize: 19 }}>That page is not on the fixture list.</p>
        <p><Link className="btn btn-red" to="/">Back to the courts</Link></p>
      </div>
    </div>
  );
}
