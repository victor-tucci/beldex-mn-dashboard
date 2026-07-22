export const fmtNum = (n, d = 0) =>
  Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: 0 });

export const fmtBdx = (n) => `${fmtNum(n, 2)} BDX`;

export function shortHash(h, head = 8, tail = 6) {
  if (!h) return '—';
  return h.length <= head + tail ? h : `${h.slice(0, head)}…${h.slice(-tail)}`;
}

export function timeAgo(unixSeconds) {
  if (!unixSeconds) return '—';
  const secs = Math.max(0, Math.floor(Date.now() / 1000) - Number(unixSeconds));
  const units = [
    ['d', 86400],
    ['h', 3600],
    ['m', 60],
    ['s', 1],
  ];
  for (const [label, size] of units) {
    if (secs >= size) return `${Math.floor(secs / size)}${label} ago`;
  }
  return 'just now';
}
