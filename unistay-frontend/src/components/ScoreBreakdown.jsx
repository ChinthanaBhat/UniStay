const TRUST_ROWS = [
  ["verification", "Host verified", 30],
  ["reviews", "Student reviews", 30],
  ["completeness", "Listing completeness", 25],
  ["responseRate", "Host response rate", 15],
];

const MATCH_ROWS = [
  ["budget", "Budget fit", 25],
  ["distance", "Distance to campus", 20],
  ["amenities", "Amenities", 15],
  ["roomType", "Room type", 10],
  ["gender", "Gender fit", 10],
  ["mess", "Mess", 10],
  ["lifestyle", "Semester info", 10],
];

function Bars({ rows, breakdown }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {rows.map(([key, label, max]) => {
        const value = Number(breakdown?.[key]) || 0;
        return (
          <li key={key}>
            <div className="flex justify-between gap-2 text-[11px] text-ink/80">
              <span>{label}</span>
              <span className="font-semibold text-ink">
                {value} / {max}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// Shows exactly how the rule-based Trust Score and Match Score were added up.
export default function ScoreBreakdown({ listing }) {
  const hasTrust = typeof listing.trustScore === "number";
  const hasMatch = typeof listing.matchScore === "number";
  if (!hasTrust && !hasMatch) return null;

  return (
    <div className="mt-4 space-y-4 rounded-btn border border-ink/10 bg-surface p-3.5 text-xs">
      {hasTrust && (
        <div>
          <p className="font-semibold text-ink">Trust Score: {listing.trustScore} / 100</p>
          <Bars rows={TRUST_ROWS} breakdown={listing.trustBreakdown} />
          {listing.trustBreakdown?.reportPenalty > 0 && (
            <p className="mt-1.5 text-[11px] font-semibold text-red-700">
              Open reports: -{listing.trustBreakdown.reportPenalty}
            </p>
          )}
        </div>
      )}
      {hasMatch && (
        <div>
          <p className="font-semibold text-brand-dark">Match Score: {listing.matchScore}%</p>
          <Bars rows={MATCH_ROWS} breakdown={listing.matchBreakdown} />
        </div>
      )}
      <p className="text-[11px] text-muted">
        Both scores are simple rules added up from the details above, not a hidden model.
      </p>
    </div>
  );
}