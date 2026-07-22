import { fmtNum } from '../format.js';

function Stat({ label, value, sub, tone }) {
  return (
    <div className={`stat${tone ? ` stat--${tone}` : ''}`}>
      <div className="stat__value">{value}</div>
      <div className="stat__label">{label}</div>
      {sub && <div className="stat__sub">{sub}</div>}
    </div>
  );
}

export default function Summary({ data, error, loading }) {
  if (error) return <section className="statbar statbar--error">⚠ Daemon: {error}</section>;
  if (loading || !data) return <section className="statbar statbar--loading">Loading master nodes…</section>;

  const s = data.summary || {};
  const stakedM = (s.staked || 0) / 1_000_000;

  return (
    <section className="statbar statbar--5">
      <Stat label="Height" value={data.height ? fmtNum(data.height) : '—'} />
      <Stat label="Total nodes" value={fmtNum(s.total)} />
      <Stat label="Active" value={fmtNum(s.active)} tone="ok" />
      <Stat label="Decommissioned" value={fmtNum(s.decommissioned)} tone="warn" />
      <Stat label="Total staked" value={`${fmtNum(stakedM, 2)}M`} sub="BDX" />
    </section>
  );
}
