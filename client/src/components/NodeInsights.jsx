import { useMemo } from 'react';
import Card from './Card.jsx';
import BarList from './BarList.jsx';
import { fmtNum, shortHash } from '../format.js';

const STATUS_ORDER = ['active', 'decommissioned', 'awaiting'];
const STATUS_LABEL = { active: 'Active', decommissioned: 'Decommissioned', awaiting: 'Awaiting' };

// Beldex targets ~30 second blocks; used to estimate unlock time.
const BLOCK_SECONDS = 30;

function humanizeBlocks(blocks) {
  if (blocks == null || blocks <= 0) return '—';
  const mins = blocks * (BLOCK_SECONDS / 60);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  if (d > 0) return `~${d}d ${h}h`;
  if (h > 0) return `~${h}h`;
  return `~${Math.max(1, Math.round(mins))}m`;
}

export default function NodeInsights({ data, error, loading }) {
  const nodes = data?.nodes || [];
  const height = data?.height || 0;

  const byVersion = useMemo(() => {
    const m = new Map();
    for (const n of nodes) {
      const v = n.version || 'unknown';
      m.set(v, (m.get(v) || 0) + 1);
    }
    return [...m.entries()]
      .map(([label, count]) => ({ key: label, label, count }))
      .sort((a, b) => b.count - a.count);
  }, [nodes]);

  const byIp = useMemo(() => {
    const m = new Map();
    for (const n of nodes) {
      const ip = n.public_ip;
      if (!ip || ip === '0.0.0.0') continue;
      m.set(ip, (m.get(ip) || 0) + 1);
    }
    return [...m.entries()]
      .map(([label, count]) => ({ key: label, label, count }))
      .sort((a, b) => b.count - a.count);
  }, [nodes]);

  const states = useMemo(() => {
    const s = data?.summary || {};
    return STATUS_ORDER.map((k) => ({ key: k, label: STATUS_LABEL[k], count: s[k] || 0 })).filter(
      (x) => x.count > 0
    );
  }, [data]);

  const unlocking = useMemo(
    () =>
      nodes
        .filter((n) => n.requested_unlock_height > 0)
        .map((n) => ({ ...n, blocksLeft: height ? n.requested_unlock_height - height : null }))
        .sort((a, b) => a.requested_unlock_height - b.requested_unlock_height),
    [nodes, height]
  );

  const total = nodes.length;

  return (
    <div className="dist">
      <div className="dist__cols">
        <Card
          title="Node states"
          loading={loading}
          error={error}
          right={data ? <span className="badge">{fmtNum(total)} total</span> : null}
        >
          {states.length ? (
            <BarList items={states} total={total} limit={5} />
          ) : (
            <div className="empty">No state data.</div>
          )}
        </Card>

        <Card
          title="Version distribution"
          loading={loading}
          error={error}
          right={data ? <span className="badge">{fmtNum(byVersion.length)} versions</span> : null}
        >
          {byVersion.length ? (
            <BarList items={byVersion} total={total} limit={10} />
          ) : (
            <div className="empty">No version data.</div>
          )}
        </Card>
      </div>

      <div className="dist__cols">
        <Card
          title="IPs by node count"
          loading={loading}
          error={error}
          right={data ? <span className="badge">{fmtNum(byIp.length)} IPs</span> : null}
        >
          {byIp.length ? (
            <BarList items={byIp} total={total} limit={12} />
          ) : (
            <div className="empty">No IP data.</div>
          )}
        </Card>

        <Card
          title="Unlocking nodes"
          loading={loading}
          error={error}
          right={data ? <span className="badge">{fmtNum(unlocking.length)} unlocking</span> : null}
        >
          {unlocking.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Pubkey</th>
                    <th className="num">Unlock height</th>
                    <th className="num">Blocks left</th>
                    <th className="num">ETA</th>
                  </tr>
                </thead>
                <tbody>
                  {unlocking.slice(0, 50).map((n) => (
                    <tr key={n.pubkey}>
                      <td className="mono" title={n.pubkey}>
                        {shortHash(n.pubkey)}
                      </td>
                      <td className="num">{fmtNum(n.requested_unlock_height)}</td>
                      <td className="num">{n.blocksLeft != null ? fmtNum(Math.max(0, n.blocksLeft)) : '—'}</td>
                      <td className="num">{humanizeBlocks(n.blocksLeft)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">No nodes are currently unlocking.</div>
          )}
        </Card>
      </div>
    </div>
  );
}
