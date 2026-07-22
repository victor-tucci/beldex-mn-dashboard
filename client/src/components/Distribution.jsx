import Card from './Card.jsx';
import BarList from './BarList.jsx';
import WorldMap from './WorldMap.jsx';
import { fmtNum } from '../format.js';

export default function Distribution({ data, error, loading }) {
  const countryItems = (data?.byCountry || []).map((c) => ({
    key: c.countryCode,
    label: c.country,
    code: c.countryCode,
    count: c.count,
  }));
  const asnItems = (data?.byAsn || []).map((a, i) => ({
    key: (a.asn || a.name) + i,
    label: a.name,
    count: a.count,
  }));

  const geoTotal = data?.geolocated || 0;

  return (
    <div className="dist">
      <Card
        title="Node map"
        loading={loading}
        error={error}
        right={
          data ? (
            <span className="badge">
              {fmtNum(geoTotal)} located
              {data.unresolved ? ` · ${fmtNum(data.unresolved)} unknown` : ''}
            </span>
          ) : null
        }
      >
        <WorldMap points={data?.points || []} />
      </Card>

      <div className="dist__cols">
        <Card
          title="IPs by country"
          loading={loading}
          error={error}
          right={data ? <span className="badge">{fmtNum(data.countries)} countries</span> : null}
        >
          {countryItems.length ? (
            <BarList items={countryItems} total={geoTotal} withFlag limit={14} />
          ) : (
            <div className="empty">No location data yet.</div>
          )}
        </Card>

        <Card title="IPs by ASN / provider" loading={loading} error={error}>
          {asnItems.length ? (
            <BarList items={asnItems} total={geoTotal} limit={14} />
          ) : (
            <div className="empty">No provider data yet.</div>
          )}
        </Card>
      </div>
    </div>
  );
}
