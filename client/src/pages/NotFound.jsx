import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="wrap empty section">
      <h1>This page does not exist</h1>
      <p>The link may be old or mistyped.</p>
      <Link to="/" className="btn">Go to the home page</Link>
    </div>
  );
}
