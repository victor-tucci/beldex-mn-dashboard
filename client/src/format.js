export const fmtNum = (n, d = 0) =>
  Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: 0 });

export const fmtBdx = (n) => `${fmtNum(n, 2)} BDX`;

export const fmtCompact = (n) =>
  n == null ? '—' : Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 2 }).format(n);

export const fmtUsd = (n, d = 2) =>
  n == null ? '—' : `$${Number(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}`;

export const fmtBytes = (b) => {
  if (b == null) return '—';
  const gb = b / 1e9;
  return gb >= 1 ? `${fmtNum(gb, 2)} GB` : `${fmtNum(b / 1e6, 1)} MB`;
};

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
