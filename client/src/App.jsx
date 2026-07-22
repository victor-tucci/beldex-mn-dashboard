import { api, usePolling } from './api.js';
import Summary from './components/Summary.jsx';
import MasternodeList from './components/MasternodeList.jsx';
import ErrorState from './components/ErrorState.jsx';

export default function App() {
  const state = usePolling(api.masternodes, 20000);
  const { data, error, loading, reload } = state;

  const conn = error ? 'down' : data ? 'up' : 'idle';
  const connLabel = error ? 'Disconnected' : data ? 'Connected' : 'Connecting…';

  // Children should keep showing the last good data even mid-error; the banner
  // communicates the transient failure instead of blanking the panels.
  const childState = { data, loading, error: data ? null : error };

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__title">
          <h1>
            <span className={`logo-dot logo-dot--${conn}`} /> Beldex Masternode Dashboard
          </h1>
          <span className={`conn conn--${conn}`}>
            <span className="conn__dot" />
            {connLabel}
          </span>
        </div>
        <p className="app__subtitle">Live master node state from the Beldex daemon</p>
      </header>

      <main className="app__main">
        {error && !data ? (
          <ErrorState message={error} onRetry={reload} retrying={loading} />
        ) : (
          <>
            {error && data && (
              <div className="banner banner--warn">
                <span className="banner__text">
                  <span className="banner__dot" /> Couldn’t refresh — showing last known data.
                </span>
                <button className="btn btn--sm" onClick={reload} disabled={loading}>
                  {loading ? 'Retrying…' : 'Retry'}
                </button>
              </div>
            )}
            <Summary {...childState} />
            <MasternodeList {...childState} />
          </>
        )}
      </main>

      <footer className="app__footer">
        Data via the Beldex daemon RPC (<code>get_master_nodes</code>). Configure the endpoint in{' '}
        <code>server/.env</code>.
      </footer>
    </div>
  );
}
