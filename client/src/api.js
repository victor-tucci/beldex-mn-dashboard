// All requests go through the Express backend (same origin in dev via Vite proxy).
const BASE = import.meta.env.VITE_API_BASE || '';

async function get(path) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`);
  } catch {
    // Network-level failure: dev server up but backend/proxy not reachable.
    throw new Error('Cannot reach the dashboard backend. Is the API server running on port 4000?');
  }

  // Read as text first so an empty or non-JSON body doesn't throw a cryptic
  // "Unexpected end of JSON input" — that happens when the proxy returns an
  // empty response (e.g. the backend crashed or the daemon is unreachable).
  const text = await res.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!body) {
    throw new Error(
      res.ok
        ? 'The backend returned an empty response.'
        : `Backend error ${res.status}${res.statusText ? ' ' + res.statusText : ''}. ` +
          'Check that the API server is running and the daemon endpoint is reachable.'
    );
  }

  if (!res.ok || !body.ok) {
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return body.data;
}

export const api = {
  overview: () => get('/api/overview'),
  masternodes: () => get('/api/masternodes'),
  distribution: () => get('/api/distribution'),
};

// Small React hook for polling an async source on an interval.
import { useEffect, useRef, useState, useCallback } from 'react';

export function usePolling(fn, intervalMs = 15000, enabled = true) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const savedFn = useRef(fn);
  savedFn.current = fn;

  const load = useCallback(async () => {
    try {
      const result = await savedFn.current();
      setData(result);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    load();
    const id = setInterval(load, intervalMs);
    return () => clearInterval(id);
  }, [load, intervalMs, enabled]);

  return { data, error, loading, reload: load };
}
