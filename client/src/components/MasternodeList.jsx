import { useEffect, useMemo, useState } from 'react';
import Card from './Card.jsx';
import Pager from './Pager.jsx';
import { fmtBdx, fmtNum, shortHash, timeAgo } from '../format.js';

const PAGE_SIZE = 25;

const STATUS_LABEL = { active: 'Active', decommissioned: 'Decommissioned', awaiting: 'Awaiting' };
const STATUS_PILL = { active: 'pill--ok', decommissioned: 'pill--warn', awaiting: 'pill--dim' };

export default function MasternodeList({ data, error, loading }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copied, setCopied] = useState(null);
  const [page, setPage] = useState(1);

  const copyPubkey = async (pubkey) => {
    try {
      await navigator.clipboard.writeText(pubkey);
    } catch {
      // Fallback for non-secure contexts where the Clipboard API is unavailable.
      const ta = document.createElement('textarea');
      ta.value = pubkey;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(pubkey);
    setTimeout(() => setCopied((c) => (c === pubkey ? null : c)), 1200);
  };

  const allNodes = data?.nodes || [];

  const nodes = useMemo(() => {
    let list = allNodes;
    if (statusFilter !== 'all') list = list.filter((n) => n.status === statusFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (n) =>
          n.pubkey?.toLowerCase().includes(q) ||
          n.operator_address?.toLowerCase().includes(q) ||
          n.public_ip?.includes(q)
      );
    }
    return list;
  }, [allNodes, query, statusFilter]);

  const activeCount = allNodes.filter((n) => n.active).length;

  // Reset to the first page whenever the filtered result set changes.
  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, nodes.length]);

  const totalPages = Math.max(1, Math.ceil(nodes.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const pageNodes = nodes.slice(start, start + PAGE_SIZE);

  return (
    <Card
      title="Masternodes"
      loading={loading}
      error={error}
      right={
        data ? (
          <span className="badge">
            {fmtNum(activeCount)} active / {fmtNum(allNodes.length)}
          </span>
        ) : null
      }
    >
      <div className="toolbar">
        <input
          className="input"
          placeholder="Search pubkey, operator or IP…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className="input select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active only</option>
          <option value="decommissioned">Decommissioned only</option>
          <option value="awaiting">Awaiting only</option>
        </select>
      </div>

      {nodes.length === 0 ? (
        <div className="empty">
          No masternodes to show. If the list is empty, point <code>BELDEX_DAEMON_RPC_URL</code> at a
          reachable daemon in <code>server/.env</code>.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Pubkey</th>
                <th>Status</th>
                <th>IP</th>
                <th>Ver</th>
                <th className="num">Reg. height</th>
                <th className="num">Decomm</th>
                <th className="num">Downtime</th>
                <th className="num">Last proof</th>
                <th className="num">Stake</th>
              </tr>
            </thead>
            <tbody>
              {pageNodes.map((n) => (
                <tr key={n.pubkey}>
                  <td
                    className="mono pubkey"
                    title={copied === n.pubkey ? 'Copied!' : `${n.pubkey}\nClick to copy`}
                    onClick={() => copyPubkey(n.pubkey)}
                  >
                    {copied === n.pubkey ? '✓ Copied' : shortHash(n.pubkey)}
                  </td>
                  <td>
                    <span className={`pill ${STATUS_PILL[n.status]}`}>{STATUS_LABEL[n.status]}</span>
                  </td>
                  <td className="mono" title={`storage: ${n.storage_server_reachable ? 'ok' : 'down'} · belnet: ${n.belnet_reachable ? 'ok' : 'down'}`}>
                    {n.public_ip || '—'}
                  </td>
                  <td className="mono">{n.version || '—'}</td>
                  <td className="num">{fmtNum(n.registration_height)}</td>
                  <td className="num">{fmtNum(n.decommission_count)}</td>
                  <td className="num" title="earned_downtime_blocks">{fmtNum(n.earned_downtime_blocks)}</td>
                  <td className="num" title={n.last_uptime_proof ? new Date(n.last_uptime_proof * 1000).toLocaleString() : 'no proof seen'}>
                    {n.last_uptime_proof ? timeAgo(n.last_uptime_proof) : '—'}
                  </td>
                  <td className="num">{fmtBdx(n.total_contributed)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <Pager
            page={current}
            totalPages={totalPages}
            onPage={setPage}
            rangeStart={nodes.length ? start + 1 : 0}
            rangeEnd={start + pageNodes.length}
            total={nodes.length}
          />
        </div>
      )}
    </Card>
  );
}
