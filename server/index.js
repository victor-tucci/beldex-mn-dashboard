import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import * as beldex from './beldex.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

// Tiny in-memory cache so we don't hammer the daemon on every client poll.
const cache = new Map();
function cached(key, ttlMs, producer) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return Promise.resolve(hit.value);
  return Promise.resolve(producer()).then((value) => {
    cache.set(key, { at: Date.now(), value });
    return value;
  });
}

function handle(producer) {
  return async (_req, res) => {
    try {
      const data = await producer();
      res.json({ ok: true, data });
    } catch (err) {
      console.error(err.message);
      res.status(502).json({ ok: false, error: err.message });
    }
  };
}

app.get('/api/health', (_req, res) =>
  res.json({ ok: true, config: { daemon: beldex.config.DAEMON_RPC_URL } })
);

app.get('/api/overview', handle(() => cached('overview', 30000, beldex.getOverview)));
app.get('/api/masternodes', handle(() => cached('mn', 15000, beldex.getMasternodes)));
app.get('/api/distribution', handle(() => cached('dist', 60000, beldex.getDistribution)));

app.listen(PORT, () => {
  console.log(`Beldex MN dashboard API listening on http://localhost:${PORT}`);
  console.log(`  daemon: ${beldex.config.DAEMON_RPC_URL}`);
});
