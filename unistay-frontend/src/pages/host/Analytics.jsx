import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../api/client";

function Stat({ label, value, hint }) {
  return (
    <div className="ui-card p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 font-heading text-3xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/host/analytics")
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (!data) return <p className="text-sm text-muted">Loading</p>;

  const { totals, listings, responseRate } = data;
  const inquiryRate = totals.views > 0 ? Math.round((totals.inquiries / totals.views) * 100) : null;

  return (
    <section className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Host</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Listing analytics</h1>
        <p className="mt-1 text-sm text-muted">
          Replying quickly raises your response rate, which feeds the Trust Score students see.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Page views" value={totals.views} hint="Counted for guests and students" />
        <Stat label="Wishlist saves" value={totals.saves} />
        <Stat label="Inquiries" value={totals.inquiries} hint={inquiryRate === null ? "" : `${inquiryRate} per 100 views`} />
        <Stat label="Visit requests" value={totals.visitRequests} />
        <Stat label="Response rate" value={`${responseRate}%`} />
      </div>

      {listings.length === 0 ? (
        <p className="ui-card p-6 text-sm text-muted">
          You have no listings yet.{" "}
          <Link to="/host/listings/new" className="font-semibold text-brand underline">
            Add one
          </Link>
        </p>
      ) : (
        <div className="ui-card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Listing</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Views</th>
                <th className="px-3 py-3">Saves</th>
                <th className="px-3 py-3">Inquiries</th>
                <th className="px-3 py-3">Avg reply time</th>
                <th className="px-3 py-3">Visits (confirmed)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {listings.map((l) => (
                <tr key={l._id}>
                  <td className="px-4 py-3 font-semibold text-ink">{l.title}</td>
                  <td className="px-3 py-3 capitalize">{l.status}</td>
                  <td className="px-3 py-3">{l.views}</td>
                  <td className="px-3 py-3">{l.saves}</td>
                  <td className="px-3 py-3">{l.inquiries}</td>
                  <td className="px-3 py-3">{l.avgResponseHours === null ? "No replies yet" : `${l.avgResponseHours} h`}</td>
                  <td className="px-3 py-3">
                    {l.visitRequests} ({l.visitsConfirmed})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}