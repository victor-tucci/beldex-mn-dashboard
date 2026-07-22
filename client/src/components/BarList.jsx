import { useState } from 'react';
import { fmtNum } from '../format.js';

// Flag emoji from a 2-letter ISO country code.
function flag(cc) {
  if (!cc || cc.length !== 2) return '🏳️';
  const A = 0x1f1e6;
  return String.fromCodePoint(A + (cc.charCodeAt(0) - 65), A + (cc.charCodeAt(1) - 65));
}

export default function BarList({ items, total, limit = 12, withFlag = false }) {
  const [expanded, setExpanded] = useState(false);
  const max = items.length ? items[0].count : 1;
  const shown = expanded ? items : items.slice(0, limit);

  return (
    <ul className="barlist">
      {shown.map((it, i) => {
        const pct = total ? Math.round((it.count / total) * 100) : 0;
        return (
          <li className="barlist__row" key={it.key || it.label + i}>
            <div className="barlist__label" title={it.label}>
              {withFlag && <span className="barlist__flag">{flag(it.code)}</span>}
              <span className="barlist__name">{it.label}</span>
            </div>
            <div className="barlist__track">
              <div className="barlist__fill" style={{ width: `${(it.count / max) * 100}%` }} />
            </div>
            <div className="barlist__val">
              {fmtNum(it.count)} <span className="barlist__pct">{pct}%</span>
            </div>
          </li>
        );
      })}
      {items.length > limit && (
        <li>
          <button type="button" className="barlist__more" onClick={() => setExpanded((v) => !v)}>
            {expanded ? 'Show less' : `+${items.length - limit} more`}
          </button>
        </li>
      )}
    </ul>
  );
}
