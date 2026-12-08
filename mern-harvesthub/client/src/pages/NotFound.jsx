import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page">
      <div className="wrap notfound">
        <span className="eyebrow">Off the farm</span>
        <h1><span className="notfound-num">404</span></h1>
        <p style={{ fontSize: 19 }}>That plot isn&rsquo;t in this week&rsquo;s harvest.</p>
        <p><Link className="btn btn-red" to="/">Back to the market</Link></p>
      </div>
    </div>
  );
}
