import { fmtNum } from '../format.js';

// Build a compact page window with ellipses, e.g. 1 … 4 5 [6] 7 8 … 20
function pageWindow(page, total) {
  const out = [];
  const push = (v) => out.push(v);
  const around = 1;
  const lo = Math.max(2, page - around);
  const hi = Math.min(total - 1, page + around);

  push(1);
  if (lo > 2) push('…');
  for (let i = lo; i <= hi; i++) push(i);
  if (hi < total - 1) push('…');
  if (total > 1) push(total);
  return out;
}

export default function Pager({ page, totalPages, onPage, rangeStart, rangeEnd, total }) {
  if (totalPages <= 1) {
    return (
      <div className="pager">
        <span className="pager__info">{fmtNum(total)} node{total === 1 ? '' : 's'}</span>
      </div>
    );
  }

  const items = pageWindow(page, totalPages);

  return (
    <div className="pager">
      <span className="pager__info">
        {fmtNum(rangeStart)}–{fmtNum(rangeEnd)} of {fmtNum(total)}
      </span>
      <div className="pager__controls">
        <button className="pager__btn" onClick={() => onPage(page - 1)} disabled={page <= 1}>
          ‹ Prev
        </button>
        {items.map((it, i) =>
          it === '…' ? (
            <span key={`e${i}`} className="pager__ellipsis">
              …
            </span>
          ) : (
            <button
              key={it}
              className={`pager__btn ${it === page ? 'pager__btn--active' : ''}`}
              onClick={() => onPage(it)}
            >
              {it}
            </button>
          )
        )}
        <button className="pager__btn" onClick={() => onPage(page + 1)} disabled={page >= totalPages}>
          Next ›
        </button>
      </div>
    </div>
  );
}
