import Card from './Card.jsx';
import BarList from './BarList.jsx';
import { fmtNum, fmtCompact, fmtUsd, fmtBytes, shortHash } from '../format.js';

function Tile({ label, value, sub, subTone }) {
  return (
    <div className="tile">
      <div className="tile__label">{label}</div>
      <div className="tile__value">{value}</div>
      {sub != null && <div className={`tile__sub${subTone ? ` tile__sub--${subTone}` : ''}`}>{sub}</div>}
    </div>
  );
}

export default function Overview({ data, error, loading }) {
  if (error && !data) return <section className="statbar statbar--error">⚠ {error}</section>;
  if (loading && !data) return <section className="statbar statbar--loading">Loading overview…</section>;
  if (!data) return null;

  const change = data.change24h;
  const changeStr = change == null ? null : `${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}% 24h`;

  const operators = (data.operators || []).map((o) => ({
    key: o.address,
    label: shortHash(o.address, 10, 8),
    count: o.count,
  }));

  return (
    <div className="dist">
      <section className="tiles">
        <Tile
          label="BDX price"
          value={data.price == null ? '—' : fmtUsd(data.price, 5)}
          sub={changeStr}
          subTone={change == null ? undefined : change >= 0 ? 'up' : 'down'}
        />
        <Tile label="Market cap" value={data.marketCap == null ? '—' : fmtUsd(data.marketCap, 0)} />
        <Tile
          label="Circulating supply"
          value={data.circulatingSupply == null ? '—' : `${fmtCompact(data.circulatingSupply)}`}
          sub="BDX"
        />
        <Tile label="Blockchain size" value={fmtBytes(data.dbSizeBytes)} />
        <Tile label="Masternodes" value={fmtNum(data.nodeCount)} sub={`${fmtNum(data.activeCount)} active`} />
        <Tile
          label="Locked in staking"
          value={data.lockedPct == null ? '—' : `${fmtNum(data.lockedPct, 1)}%`}
          sub={`${fmtCompact(data.staked)} BDX`}
        />
      </section>

      <Card
        title="Masternodes by operator"
        loading={loading}
        error={error}
        right={<span className="badge">{fmtNum(operators.length)} operators</span>}
      >
        {operators.length ? (
          <BarList items={operators} total={data.nodeCount} limit={12} />
        ) : (
          <div className="empty">No operator data.</div>
        )}
      </Card>
    </div>
  );
}
