// Client for the Beldex daemon RPC. The dashboard uses a single call —
// get_master_nodes — so everything below is built around that.
//
// The daemon endpoint is configurable via BELDEX_DAEMON_RPC_URL (see .env.example).

import { geolocate } from './geo.js';

const DAEMON_RPC_URL = (process.env.BELDEX_DAEMON_RPC_URL || 'http://127.0.0.1:19091').replace(/\/$/, '');
const TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 60000);

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`Upstream ${res.status} ${res.statusText} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// --- Daemon RPC (JSON-RPC 2.0) ---

async function rpc(method, params = {}) {
  const body = await fetchJson(`${DAEMON_RPC_URL}/json_rpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: '0', method, params }),
  });
  if (body.error) throw new Error(`RPC ${method}: ${body.error.message}`);
  return body.result;
}

// The Beldex daemon exposes master node state via get_master_nodes.
// The node list lives under result.master_node_states, but we fall back to
// whichever array field is present so this keeps working across daemon versions.
export async function getMasternodes() {
  const result = await rpc('get_master_nodes');
  const states =
    result?.master_node_states ||
    result?.service_node_states ||
    Object.values(result || {}).find(Array.isArray) ||
    [];
  const nodes = states.map(normaliseNode);
  return {
    height: result?.height ?? result?.target_height ?? maxStateHeight(nodes),
    summary: summarise(nodes),
    nodes,
  };
}

function atomicToBdx(atomic) {
  // Beldex uses 9 decimal places (1 BDX = 1e9 atomic units).
  return Number(atomic || 0) / 1e9;
}

// Operator cut is stored as "portions" out of a fixed maximum (~2^64).
const STAKING_PORTIONS = 18446744073709551612n;
function operatorFeePercent(portions) {
  if (portions === undefined || portions === null) return null;
  try {
    const p = BigInt(portions);
    return Number((p * 10000n) / STAKING_PORTIONS) / 100;
  } catch {
    return null;
  }
}

function statusOf(n) {
  if (n.active) return 'active';
  if (n.funded) return 'decommissioned'; // funded but not currently in the active set
  return 'awaiting'; // not yet fully funded
}

function normaliseNode(n) {
  const contributors = (n.contributors || []).map((c) => ({
    address: c.address,
    amount: atomicToBdx(c.amount),
    reserved: atomicToBdx(c.reserved),
  }));
  const ver = (v) => (Array.isArray(v) ? v.join('.') : null);
  return {
    pubkey: n.master_node_pubkey || n.service_node_pubkey,
    status: statusOf(n),
    active: !!n.active,
    funded: !!n.funded,
    public_ip: n.public_ip,
    version: ver(n.master_node_version) || ver(n.service_node_version),
    storage_server_reachable: n.storage_server_reachable,
    belnet_reachable: n.belnet_reachable,
    registration_height: n.registration_height,
    registration_hf_version: n.registration_hf_version,
    state_height: n.state_height,
    last_reward_block_height: n.last_reward_block_height,
    requested_unlock_height: n.requested_unlock_height,
    decommission_count: n.decommission_count ?? 0,
    earned_downtime_blocks: n.earned_downtime_blocks ?? 0,
    last_decomm_reasons: n.last_decomm_reasons,
    last_uptime_proof: n.last_uptime_proof, // unix seconds; 0 = none seen
    operator_address: n.operator_address,
    operator_fee_percent: operatorFeePercent(n.portions_for_operator),
    total_contributed: atomicToBdx(n.total_contributed),
    staking_requirement: atomicToBdx(n.staking_requirement),
    num_contributors: contributors.length,
    contributors,
  };
}

function maxStateHeight(nodes) {
  return nodes.reduce((m, n) => Math.max(m, n.state_height || 0), 0) || null;
}

// Geographic / network distribution of the master nodes, à la dashboard.oxen.io/2.
// Geolocates each node's public IP and aggregates by country, ASN and map point.
export async function getDistribution() {
  const { nodes } = await getMasternodes();
  const ips = nodes.map((n) => n.public_ip).filter(Boolean);
  const geo = await geolocate(ips);

  const byCountry = new Map(); // code -> { country, countryCode, count }
  const byAsn = new Map(); // key -> { asn, name, count }
  const points = new Map(); // "lat,lon" -> { lat, lon, count, country }
  let geolocated = 0;

  for (const n of nodes) {
    const g = n.public_ip ? geo.get(n.public_ip) : null;
    if (!g) continue;
    geolocated++;

    const cc = g.countryCode || 'XX';
    const country = g.country || 'Unknown';
    const c = byCountry.get(cc) || { country, countryCode: cc, count: 0 };
    c.count++;
    byCountry.set(cc, c);

    const asnKey = g.as || g.asname || 'Unknown';
    const name = g.asname || g.isp || g.as || 'Unknown';
    const a = byAsn.get(asnKey) || { asn: g.as || null, name, count: 0 };
    a.count++;
    byAsn.set(asnKey, a);

    if (typeof g.lat === 'number' && typeof g.lon === 'number') {
      const key = `${g.lat.toFixed(1)},${g.lon.toFixed(1)}`;
      const p =
        points.get(key) ||
        { lat: g.lat, lon: g.lon, count: 0, active: 0, decommissioned: 0, awaiting: 0, country };
      p.count++;
      p[n.status] = (p[n.status] || 0) + 1;
      points.set(key, p);
    }
  }

  const sortDesc = (arr) => arr.sort((x, y) => y.count - x.count);
  return {
    total: nodes.length,
    geolocated,
    unresolved: nodes.length - geolocated,
    countries: byCountry.size,
    byCountry: sortDesc([...byCountry.values()]),
    byAsn: sortDesc([...byAsn.values()]),
    points: [...points.values()],
  };
}

function summarise(nodes) {
  const s = { total: nodes.length, active: 0, decommissioned: 0, awaiting: 0, staked: 0 };
  for (const n of nodes) {
    if (n.status === 'active') s.active++;
    else if (n.status === 'decommissioned') s.decommissioned++;
    else s.awaiting++;
    s.staked += n.total_contributed;
  }
  return s;
}

// Daemon node/chain info (height, difficulty, database size, etc.).
export function getInfo() {
  return rpc('get_info');
}

// BDX market data (price, supply, market cap) from CoinGecko. Cached ~5 min
// since these values move slowly and CoinGecko rate-limits.
let marketCache = { at: 0, value: null };
async function getMarket() {
  if (marketCache.value && Date.now() - marketCache.at < 5 * 60 * 1000) return marketCache.value;
  try {
    const arr = await fetchJson('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=beldex');
    const m = Array.isArray(arr) ? arr[0] : null;
    const value = m
      ? {
          price: m.current_price ?? null,
          change24h: m.price_change_percentage_24h ?? null,
          marketCap: m.market_cap ?? null,
          circulatingSupply: m.circulating_supply ?? null,
          totalSupply: m.total_supply ?? null,
        }
      : null;
    marketCache = { at: Date.now(), value };
    return value;
  } catch (err) {
    console.error('market fetch failed:', err.message);
    return marketCache.value; // fall back to last good value (may be null)
  }
}

// Landing-page overview à la dashboard.oxen.io/1: market, chain and node stats,
// plus the operators running the most master nodes.
export async function getOverview() {
  const mn = await getMasternodes();
  const [info, market] = await Promise.all([getInfo().catch(() => null), getMarket().catch(() => null)]);

  const opMap = new Map();
  for (const n of mn.nodes) {
    if (!n.operator_address) continue;
    opMap.set(n.operator_address, (opMap.get(n.operator_address) || 0) + 1);
  }
  const operators = [...opMap.entries()]
    .map(([address, count]) => ({ address, count }))
    .sort((a, b) => b.count - a.count);

  const staked = mn.summary.staked;
  const circulating = market?.circulatingSupply ?? null;

  return {
    price: market?.price ?? null,
    change24h: market?.change24h ?? null,
    marketCap: market?.marketCap ?? null,
    circulatingSupply: circulating,
    totalSupply: market?.totalSupply ?? null,
    height: info?.height ?? mn.height,
    dbSizeBytes: info?.database_size ?? null,
    difficulty: info?.difficulty ?? null,
    nodeCount: mn.summary.total,
    activeCount: mn.summary.active,
    staked,
    lockedPct: circulating ? (staked / circulating) * 100 : null,
    operators,
  };
}

export const config = { DAEMON_RPC_URL, TIMEOUT_MS };
