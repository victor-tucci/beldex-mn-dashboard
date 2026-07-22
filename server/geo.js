// IP geolocation via ip-api.com (free, batched, no API key).
// Results are cached for a long time since a node's location rarely changes.
//
// Notes:
//  - The free ip-api endpoint is HTTP only and rate-limited to ~15 req/min.
//    We batch up to 100 IPs per request and cache aggressively to stay well under it.

const GEO_TTL_MS = Number(process.env.GEO_TTL_MS || 6 * 60 * 60 * 1000); // 6h
const BATCH_SIZE = 100;
const FIELDS = 'status,message,query,country,countryCode,lat,lon,as,asname,isp';

const cache = new Map(); // ip -> { at, value }

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function fetchBatch(ips) {
  const res = await fetch(`http://ip-api.com/batch?fields=${FIELDS}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ips),
  });
  if (!res.ok) throw new Error(`ip-api ${res.status} ${res.statusText}`);
  return res.json();
}

// Returns a Map<ip, geo> for the given IPs, using cache where possible.
export async function geolocate(ips) {
  const unique = [...new Set(ips.filter((ip) => ip && ip !== '0.0.0.0'))];
  const now = Date.now();
  const stale = unique.filter((ip) => {
    const hit = cache.get(ip);
    return !hit || now - hit.at > GEO_TTL_MS;
  });

  for (const batch of chunk(stale, BATCH_SIZE)) {
    try {
      const results = await fetchBatch(batch);
      for (const r of results) {
        if (r && r.query) {
          cache.set(r.query, { at: now, value: r.status === 'success' ? r : null });
        }
      }
    } catch (err) {
      // Leave these IPs unresolved for this cycle; the UI handles missing geo.
      console.error('geo batch failed:', err.message);
    }
  }

  const out = new Map();
  for (const ip of unique) out.set(ip, cache.get(ip)?.value || null);
  return out;
}
