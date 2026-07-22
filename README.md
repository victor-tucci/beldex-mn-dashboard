# Beldex Masternode Dashboard

A small full-stack dashboard for Beldex master nodes. React (Vite) frontend, a
Node/Express backend that reads a single daemon RPC call — `get_master_nodes` —
and serves it to the UI. No block explorer, no third-party APIs.

```
mn-dashboard/
├── server/        Express API (cache + normaliser) over the daemon RPC
│   ├── beldex.js  daemon RPC client + get_master_nodes normaliser
│   └── index.js   routes: /api/health, /api/masternodes
└── client/        Vite + React dashboard
    └── src/components/  Summary, MasternodeList, Card
```

## Data source

Everything comes from the Beldex daemon RPC, configured in `server/.env`:

- **`BELDEX_DAEMON_RPC_URL`** — a reachable `beldexd` `json_rpc` endpoint
  (default `http://13.234.123.185:19091`). The dashboard calls `get_master_nodes`
  and derives all summary numbers (totals, active/decommissioned counts, total
  staked) from that response.

If the daemon isn't reachable, the UI shows the error and a hint to configure the
endpoint.

## Quick start

```bash
# 1. install deps for both packages
npm install                 # root (concurrently)
npm run install:all         # server + client

# 2. configure the daemon endpoint
cp server/.env.example server/.env
#   edit BELDEX_DAEMON_RPC_URL to point at your beldexd

# 3. run both in dev (server on :4000, client on :5173)
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api/*` to the Express
backend, so there's a single origin during development.

## Production build

```bash
npm run build               # builds client into client/dist
npm start                   # runs the Express API
```

## API (backend)

All responses are wrapped as `{ ok: true, data }` or `{ ok: false, error }`.

| Route                  | Notes                                                        |
| ---------------------- | ------------------------------------------------------------ |
| `GET /api/health`      | echoes the configured daemon endpoint                        |
| `GET /api/masternodes` | `{ height, summary, nodes }` from normalised `get_master_nodes` |

`nodes[]` fields: `pubkey`, `status` (active / decommissioned / awaiting),
`public_ip`, `version`, storage/belnet reachability, `registration_height`,
`decommission_count`, `earned_downtime_blocks`, `last_uptime_proof`,
`operator_address`, `operator_fee_percent`, `total_contributed`,
`staking_requirement`, and `contributors[]`. Amounts are converted to BDX.

The response is cached in-memory for ~15s to avoid hammering the daemon.

## Notes

- Beldex amounts use 9 decimals (1 BDX = 1e9 atomic units); the backend converts
  master node amounts to BDX before sending them to the client.
- Adjust the poll interval in `App.jsx` (`usePolling(api.masternodes, intervalMs)`).
- Read-only: the dashboard never submits transactions.
