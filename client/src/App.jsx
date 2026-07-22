import { useState } from 'react';
import { api, usePolling } from './api.js';
import Summary from './components/Summary.jsx';
import MasternodeList from './components/MasternodeList.jsx';
import Distribution from './components/Distribution.jsx';
import NodeInsights from './components/NodeInsights.jsx';
import ErrorState from './components/ErrorState.jsx';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'nodes', label: 'Node stats' },
  { id: 'distribution', label: 'Distribution' },
];

export default function App() {
  const [tab, setTab] = useState('overview');

  const mn = usePolling(api.masternodes, 20000);
  const dist = usePolling(api.distribution, 30000, tab === 'distribution');

  const conn = mn.error ? 'down' : mn.data ? 'up' : 'idle';
  const connLabel = mn.error ? 'Disconnected' : mn.data ? 'Connected' : 'Connecting…';

  // Keep showing the last good data even mid-error; a banner flags the failure.
  const mnState = { data: mn.data, loading: mn.loading, error: mn.data ? null : mn.error };
  const distState = { data: dist.data, loading: dist.loading, error: dist.data ? null : dist.error };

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

        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab ${tab === t.id ? 'tab--active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="app__main">
        {mn.error && !mn.data ? (
          <ErrorState message={mn.error} onRetry={mn.reload} retrying={mn.loading} />
        ) : (
          <>
            {mn.error && mn.data && (
              <div className="banner banner--warn">
                <span className="banner__text">
                  <span className="banner__dot" /> Couldn’t refresh — showing last known data.
                </span>
                <button className="btn btn--sm" onClick={mn.reload} disabled={mn.loading}>
                  {mn.loading ? 'Retrying…' : 'Retry'}
                </button>
              </div>
            )}

            {tab === 'overview' && (
              <>
                <Summary {...mnState} />
                <MasternodeList {...mnState} />
              </>
            )}

            {tab === 'nodes' && (
              <>
                <Summary {...mnState} />
                <NodeInsights {...mnState} />
              </>
            )}

            {tab === 'distribution' && (
              <>
                <Summary {...mnState} />
                <Distribution {...distState} />
              </>
            )}
          </>
        )}
      </main>

      <footer className="app__footer">
        Master node data via the Beldex daemon RPC (<code>get_master_nodes</code>); IP geolocation via
        <code>ip-api.com</code>.
      </footer>
    </div>
  );
}
