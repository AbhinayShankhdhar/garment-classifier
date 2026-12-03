// Shows the top prediction and a bar for every garment type
export default function Results({ result }) {
  const visible = result.results.filter((r) => r.percentage > 0);
  const hiddenCount = result.results.length - visible.length;

  return (
    <div className="results">
      <p className="results-label">It looks like a</p>
      <h2 className="prediction">
        {result.prediction}
        <span className="confidence">{result.confidence}%</span>
      </h2>

      <ul className="bars">
        {visible.map((r, i) => (
          <li key={r.label} className={i === 0 ? "top" : ""}>
            <div className="bar-row">
              <span className="bar-name">{r.label}</span>
              <span className="bar-value">{r.percentage}%</span>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${r.percentage}%` }} />
            </div>
          </li>
        ))}
      </ul>

      {hiddenCount > 0 && <p className="results-note">{hiddenCount} other types scored 0%</p>}
    </div>
  );
}
