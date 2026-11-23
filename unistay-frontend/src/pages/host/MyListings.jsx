import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api, { errorMessage } from "../../api/client";
import { formatRent, imageUrl } from "../../utils/format";

const STATUS_LABELS = {
  pending: "Waiting for admin review",
  active: "Live",
  rejected: "Rejected",
};

export default function MyListings() {
  const location = useLocation();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.message || "");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get("/listings/mine");
      setListings(res.data.properties);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(listing) {
    if (!window.confirm(`Delete "${listing.title}"? This cannot be undone.`)) return;
    setError("");
    try {
      await api.delete(`/listings/${listing._id}`);
      setNotice("Listing deleted.");
      setListings((all) => all.filter((l) => l._id !== listing._id));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-brand">My listings</h1>
        <Link
          to="/host/listings/new"
          className="rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand/90 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
        >
          Add a listing
        </Link>
      </div>

      <p className="mt-2 max-w-2xl">
        New and edited listings are reviewed by an admin before they appear to students.
      </p>

      <div aria-live="polite">
        {notice && (
          <p className="mt-4 rounded-md border border-ink/30 bg-white p-3">{notice}</p>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-md border border-red-700 bg-red-50 p-3 text-red-900">
            {error}
          </p>
        )}
      </div>

      {loading && <p className="mt-6">Loading your listings</p>}

      {!loading && listings.length === 0 && !error && (
        <p className="mt-6">You have no listings yet.</p>
      )}

      <ul className="mt-6 space-y-4">
        {listings.map((l) => (
          <li
            key={l._id}
            className="flex flex-col gap-4 rounded-card border border-ink/10 bg-white p-4 sm:flex-row"
          >
            {l.images?.[0] ? (
              <img
                src={imageUrl(l.images[0].url, 300)}
                alt={`Photo of ${l.title}`}
                className="h-28 w-full rounded-md object-cover sm:w-40"
              />
            ) : (
              <div className="flex h-28 w-full items-center justify-center rounded-md bg-surface text-sm sm:w-40">
                No photos yet
              </div>
            )}

            <div className="flex-1">
              <h2 className="text-lg font-bold">{l.title}</h2>
              <p className="text-sm">{l.address}</p>
              <p className="mt-1 font-semibold">{formatRent(l.rent)}</p>
              <p
                className={`mt-2 inline-block rounded-md border px-2 py-1 text-sm font-semibold ${
                  l.status === "rejected" ? "border-red-700 text-red-900" : "border-ink/40"
                }`}
              >
                Status: {STATUS_LABELS[l.status] || l.status}
              </p>
            </div>

            <div className="flex items-start gap-3">
              {l.status === "active" && (
                <Link
                  to={`/listings/${l._id}`}
                  className="rounded-md px-3 py-2 font-semibold text-brand underline focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  View
                </Link>
              )}
              <Link
                to={`/host/listings/${l._id}/edit`}
                className="rounded-md border border-brand px-3 py-2 font-semibold text-brand hover:bg-brand hover:text-white focus:outline-none focus:ring-2 focus:ring-brand"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => handleDelete(l)}
                className="rounded-md border border-red-700 px-3 py-2 font-semibold text-red-900 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-700"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}