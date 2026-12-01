import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page page-in notfound">
      <p className="kicker">STATIC · 404</p>
      <h1>Dead air.</h1>
      <p className="page-lede">There is nothing on this frequency. The page you asked for does not exist.</p>
      <Link className="btn btn-solid" to="/">Back to the dial</Link>
    </div>
  );
}
