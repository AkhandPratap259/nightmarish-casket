// Data-driven SVG bar chart: capacity by species, animated with a
// mechanical stepped transition whenever the data changes.
export default function SpeciesChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  return (
    <div className="chart" role="img" aria-label={`Pets by species: ${data.map((d) => `${d.species} ${d.total}`).join(', ')}`}>
      {data.map((d) => (
        <div className="chart-row" key={d.species}>
          <span className="chart-label">{d.species}</span>
          <div className="chart-track">
            <div
              className="chart-bar"
              style={{ '--w': `${Math.round((d.total / max) * 100)}%` }}
            />
            <span className="chart-adopted" style={{ width: `${Math.round((d.adopted / max) * 100)}%` }} title={`${d.adopted} adopted`} />
          </div>
          <span className="chart-value">{d.total} <small>({d.adopted} adopted)</small></span>
        </div>
      ))}
      <p className="chart-legend"><span className="legend-swatch legend-total" /> total <span className="legend-swatch legend-adopted" /> adopted</p>
    </div>
  );
}
