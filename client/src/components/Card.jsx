export default function Card({ title, right, children, loading, error }) {
  return (
    <section className="card">
      <div className="card__head">
        <h2>{title}</h2>
        {right}
      </div>
      {error ? (
        <div className="card__error">⚠ {error}</div>
      ) : loading ? (
        <div className="card__loading">Loading…</div>
      ) : (
        children
      )}
    </section>
  );
}
