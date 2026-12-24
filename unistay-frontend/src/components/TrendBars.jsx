const METRICS = [
  ["signups", "New accounts"],
  ["listings", "New listings"],
  ["inquiries", "Inquiries"],
  ["visits", "Visit requests"],
];

// Last 8 weeks as simple bars. Pure CSS, no chart library.
export default function TrendBars({ trends }) {
  return (
    <section className="ui-card p-5" aria-label="Weekly trends">
      <h2 className="text-base font-bold text-ink">Last 8 weeks</h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        {METRICS.map(([key, label]) => {
          const max = Math.max(1, ...trends.map((t) => t[key]));
          const total = trends.reduce((n, t) => n + t[key], 0);
          return (
            <div key={key}>
              <p className="flex justify-between text-sm font-semibold text-ink">
                <span>{label}</span>
                <span className="text-muted">{total} total</span>
              </p>
              <div className="mt-2 flex h-16 items-end gap-1.5" role="img" aria-label={`${label} per week: ${trends.map((t) => t[key]).join(", ")}`}>
                {trends.map((t) => (
                  <div key={t.weekStart} className="flex-1" title={`Week of ${t.weekStart}: ${t[key]}`}>
                    <div className="rounded-t bg-brand" style={{ height: `${Math.max(4, (t[key] / max) * 100)}%` }} />
                  </div>
                ))}
              </div>
              <p className="mt-1 flex justify-between text-[10px] text-muted">
                <span>{trends[0]?.weekStart}</span>
                <span>{trends[trends.length - 1]?.weekStart}</span>
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}