import { useEffect, useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';

const TOPO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';
const W = 820;
const H = 420;
const MIN_K = 1;
const MAX_K = 8;

// Map-pin path with its tip at (0,0) and the head centred at (0,-20).
const PIN_PATH = 'M0,0 C-6,-9 -11,-14 -11,-20 A11,11 0 1,1 11,-20 C11,-14 6,-9 0,0 Z';

export default function WorldMap({ points = [] }) {
  const svgRef = useRef(null);
  const [land, setLand] = useState(null);
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState(null);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const [selected, setSelected] = useState({ active: true, decommissioned: true, awaiting: true });
  const drag = useRef(null);

  const toggle = (key) =>
    setSelected((s) => {
      const next = { ...s, [key]: !s[key] };
      // Don't allow all statuses to be turned off.
      if (!next.active && !next.decommissioned && !next.awaiting) return s;
      return next;
    });

  useEffect(() => {
    let alive = true;
    fetch(TOPO_URL)
      .then((r) => r.json())
      .then((topo) => {
        if (alive) setLand(feature(topo, topo.objects.countries));
      })
      .catch(() => setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const projection = useMemo(() => geoNaturalEarth1().fitSize([W, H], { type: 'Sphere' }), []);
  const path = useMemo(() => geoPath(projection), [projection]);

  const markers = useMemo(() => {
    // Count only the selected statuses at each location.
    const visible = points
      .map((p) => ({
        ...p,
        visibleCount:
          (selected.active ? p.active || 0 : 0) +
          (selected.decommissioned ? p.decommissioned || 0 : 0) +
          (selected.awaiting ? p.awaiting || 0 : 0),
      }))
      .filter((p) => p.visibleCount > 0);

    const maxVisible = visible.reduce((m, p) => Math.max(m, p.visibleCount), 1);

    return visible
      .map((p) => {
        const xy = projection([p.lon, p.lat]);
        if (!xy) return null;
        // Colour by the dominant *selected* status at the location.
        const candidates = [];
        if (selected.active) candidates.push(['active', p.active || 0]);
        if (selected.decommissioned) candidates.push(['decommissioned', p.decommissioned || 0]);
        if (selected.awaiting) candidates.push(['awaiting', p.awaiting || 0]);
        candidates.sort((a, b) => b[1] - a[1]);
        const status = candidates[0][0];
        return { x: xy[0], y: xy[1], s: 0.55 + Math.sqrt(p.visibleCount / maxVisible) * 0.85, status, ...p };
      })
      .filter(Boolean)
      .sort((a, b) => a.y - b.y);
  }, [points, projection, selected]);

  // Keep the scaled map within the viewport (no empty gutters).
  function clamp(v) {
    const k = Math.min(MAX_K, Math.max(MIN_K, v.k));
    const x = Math.min(0, Math.max(W - k * W, v.x));
    const y = Math.min(0, Math.max(H - k * H, v.y));
    return { k, x, y };
  }

  // Convert a client point to viewBox coordinates.
  function toSvg(clientX, clientY) {
    const rect = svgRef.current.getBoundingClientRect();
    return [((clientX - rect.left) / rect.width) * W, ((clientY - rect.top) / rect.height) * H];
  }

  function zoomAt(factor, sx, sy) {
    setView((v) => {
      const k = Math.min(MAX_K, Math.max(MIN_K, v.k * factor));
      // Keep the point under the cursor fixed.
      const px = (sx - v.x) / v.k;
      const py = (sy - v.y) / v.k;
      return clamp({ k, x: sx - k * px, y: sy - k * py });
    });
  }

  // Native wheel listener so we can preventDefault (React onWheel is passive).
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const [sx, sy] = toSvg(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, sx, sy);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  function onPointerDown(e) {
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!drag.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dx = ((e.clientX - drag.current.x) / rect.width) * W;
    const dy = ((e.clientY - drag.current.y) / rect.height) * H;
    setView((v) => clamp({ ...v, x: drag.current.vx + dx, y: drag.current.vy + dy }));
  }
  function onPointerUp() {
    drag.current = null;
  }

  const zoomButton = (factor) => zoomAt(factor, W / 2, H / 2);
  const reset = () => setView({ k: 1, x: 0, y: 0 });

  const transform = `translate(${view.x} ${view.y}) scale(${view.k})`;
  const tipLeft = hover ? ((view.x + view.k * hover.x) / W) * 100 : 0;
  const tipTop = hover ? ((view.y + view.k * hover.y) / H) * 100 : 0;

  return (
    <div className="worldmap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={`worldmap__svg ${drag.current ? 'is-panning' : ''}`}
        preserveAspectRatio="xMidYMid meet"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <g transform={transform}>
          <path d={path({ type: 'Sphere' })} className="worldmap__sphere" vectorEffect="non-scaling-stroke" />
          <path d={path(geoGraticule10())} className="worldmap__grat" vectorEffect="non-scaling-stroke" />
          {land &&
            land.features.map((f, i) => (
              <path key={i} d={path(f)} className="worldmap__land" vectorEffect="non-scaling-stroke" />
            ))}
          {markers.map((m, i) => (
            <g
              key={i}
              className="worldmap__pin"
              transform={`translate(${m.x} ${m.y}) scale(${m.s})`}
              onMouseEnter={() => setHover(m)}
              onMouseLeave={() => setHover((h) => (h === m ? null : h))}
            >
              <ellipse className="worldmap__pinshadow" cx="0" cy="0.5" rx="4.5" ry="1.6" />
              <path className={`worldmap__pinbody worldmap__pinbody--${m.status}`} d={PIN_PATH} />
              <circle className="worldmap__pinhole" cx="0" cy="-20" r="4" />
            </g>
          ))}
        </g>
      </svg>

      <div className="worldmap__zoom">
        <button className="worldmap__zbtn" onClick={() => zoomButton(1.4)} title="Zoom in" aria-label="Zoom in">
          +
        </button>
        <button className="worldmap__zbtn" onClick={() => zoomButton(1 / 1.4)} title="Zoom out" aria-label="Zoom out">
          −
        </button>
        <button className="worldmap__zbtn" onClick={reset} title="Reset view" aria-label="Reset view">
          ⟲
        </button>
      </div>

      <div className="worldmap__legend">
        <button
          className={`worldmap__lg worldmap__lg--active ${selected.active ? '' : 'is-off'}`}
          onClick={() => toggle('active')}
          title="Toggle active"
        >
          Active
        </button>
        <button
          className={`worldmap__lg worldmap__lg--decommissioned ${selected.decommissioned ? '' : 'is-off'}`}
          onClick={() => toggle('decommissioned')}
          title="Toggle decommissioned"
        >
          Decommissioned
        </button>
        <button
          className={`worldmap__lg worldmap__lg--awaiting ${selected.awaiting ? '' : 'is-off'}`}
          onClick={() => toggle('awaiting')}
          title="Toggle awaiting"
        >
          Awaiting
        </button>
      </div>

      {failed && !land && (
        <div className="worldmap__note">Map outlines unavailable — showing node locations only.</div>
      )}

      {hover && (
        <div className="worldmap__tip" style={{ left: `${tipLeft}%`, top: `${tipTop}%` }}>
          <strong>{hover.country || 'Unknown'}</strong>
          <span>
            {hover.count} node{hover.count === 1 ? '' : 's'}
          </span>
          {(hover.active || hover.decommissioned || hover.awaiting) && (
            <span className="worldmap__tipbreak">
              {hover.active ? `${hover.active} active` : ''}
              {hover.active && (hover.decommissioned || hover.awaiting) ? ' · ' : ''}
              {hover.decommissioned ? `${hover.decommissioned} decomm` : ''}
              {hover.decommissioned && hover.awaiting ? ' · ' : ''}
              {hover.awaiting ? `${hover.awaiting} awaiting` : ''}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
