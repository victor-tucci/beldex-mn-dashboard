export default function ErrorState({ message, onRetry, retrying }) {
  return (
    <section className="errorstate">
      <div className="errorstate__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2.5" y="4" width="19" height="7" rx="1.6" />
          <rect x="2.5" y="14" width="19" height="7" rx="1.6" />
          <line x1="6" y1="7.5" x2="6" y2="7.5" />
          <line x1="6" y1="17.5" x2="6" y2="17.5" />
          <line x1="16.5" y1="2" x2="21.5" y2="7" />
          <line x1="21.5" y1="2" x2="16.5" y2="7" />
        </svg>
      </div>

      <h2 className="errorstate__title">Can’t reach the Beldex daemon</h2>
      <p className="errorstate__msg">{message}</p>

      <div className="errorstate__hint">
        Check that the API server is running (<code>npm run dev</code>) and that{' '}
        <code>BELDEX_DAEMON_RPC_URL</code> in <code>server/.env</code> points to a reachable node.
      </div>

      <button className="btn" onClick={onRetry} disabled={retrying}>
        {retrying && <span className="btn__spinner" aria-hidden="true" />}
        {retrying ? 'Retrying…' : 'Retry now'}
      </button>
    </section>
  );
}
