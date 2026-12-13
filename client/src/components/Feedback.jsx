import { Component } from 'react';
import { RefreshIcon } from './Icons.jsx';

// Loading placeholders, error messages and an error boundary, shared by every page.
export function Spinner({ label = 'Loading' }) {
  return <span className="spinner" role="status" aria-label={label} />;
}

export function CardSkeletons({ count = 8 }) {
  return (
    <div className="grid grid--shop" aria-hidden="true">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="card card--skeleton">
          <div className="sk sk--media" />
          <div className="card__body"><div className="sk sk--line sk--short" /><div className="sk sk--line" /><div className="sk sk--line sk--mid" /></div>
        </div>
      ))}
    </div>
  );
}

export function LineSkeletons({ rows = 4 }) {
  return <div className="sk-lines" aria-hidden="true">{[...Array(rows)].map((_, i) => <div key={i} className="sk sk--line" />)}</div>;
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="error-state" role="alert">
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {onRetry && <button className="btn btn--ghost" onClick={onRetry}><RefreshIcon width="18" height="18" /> Try again</button>}
    </div>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('[ui]', error, info.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="wrap section">
        <ErrorState
          title="This page could not be shown"
          message={`${this.state.error.message}. Reload the page; your cart and wishlist are saved on this device.`}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }
}
