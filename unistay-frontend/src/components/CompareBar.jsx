import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import useCompare from "../hooks/useCompare";
import { GENDER_LABELS, ROOM_TYPES, formatStartingRent, imageUrl } from "../utils/format";
import { CheckIcon, CloseIcon, ScaleIcon } from "./Icons";

export default function CompareBar() {
  const { items, open, setOpen, toggleCompare, clearCompare } = useCompare() || {};
  const location = useLocation();
  const onListingDetail = /^\/listings\/[^/]+$/.test(location.pathname);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  if (!items || items.length === 0) return null;

  return (
    <>
      <div
        className={`fixed left-5 z-40 flex items-center gap-2 rounded-card border border-brand/30 bg-white px-3.5 py-2.5 shadow-lg ${
          onListingDetail ? "bottom-20 lg:bottom-5" : "bottom-5"
        }`}
      >
        <ScaleIcon className="h-4 w-4 text-brand" />
        <span className="text-xs font-semibold text-ink">
          Compare ({items.length}/3)
        </span>
        <button
          type="button"
          disabled={items.length < 2}
          onClick={() => setOpen(true)}
          className="ui-btn-primary px-3 py-1.5 text-xs"
        >
          Compare side-by-side
        </button>
        <button
          type="button"
          onClick={clearCompare}
          aria-label="Clear comparison list"
          className="rounded p-1 text-muted hover:text-ink"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-side listing comparison"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="ui-card max-h-[88vh] w-full max-w-5xl overflow-auto p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-3">
              <div>
                <h2 className="text-xl font-bold text-ink">Side-by-side comparison</h2>
                <p className="text-xs text-muted">
                  Comparing {items.length} selected listings across key criteria.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close comparison dialog"
                className="ui-btn-outline px-3 py-1.5 text-xs"
              >
                Close
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-ink/10 align-top">
                    <th className="w-36 py-3 pr-4 text-xs font-semibold uppercase tracking-wide text-muted">
                      Property
                    </th>
                    {items.map((p) => (
                      <th key={p._id} className="min-w-[180px] px-3 py-3">
                        <div className="space-y-2">
                          {p.images?.[0] ? (
                            <img
                              src={imageUrl(p.images[0].url, 400)}
                              alt={p.title}
                              className="h-28 w-full rounded-btn object-cover"
                            />
                          ) : (
                            <div className="flex h-28 items-center justify-center rounded-btn bg-surface text-xs text-muted">
                              No photo
                            </div>
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/listings/${p._id}`}
                              onClick={() => setOpen(false)}
                              className="font-heading text-sm font-bold text-ink hover:text-brand hover:underline"
                            >
                              {p.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleCompare(p)}
                              aria-label={`Remove ${p.title} from comparison`}
                              className="rounded p-0.5 text-muted hover:text-red-700"
                            >
                              <CloseIcon className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 text-xs sm:text-sm">
                  <tr>
                    <td className="py-2.5 pr-4 align-top font-semibold text-muted">Rent by sharing</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 text-ink">
                        {p.sharingOptions?.length
                          ? p.sharingOptions.map((o) => (
                              <div key={o.sharing}>
                                {o.sharing} sharing: Rs. {Number(o.rent).toLocaleString("en-IN")}
                              </div>
                            ))
                          : "Not listed"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Monthly rent</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 font-bold text-ink">
                        {formatStartingRent(p)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Distance</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 text-ink">
                        {typeof p.distanceKm === "number" ? `${p.distanceKm} km` : "N/A"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Trust score</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 font-semibold text-ink">
                        {typeof p.trustScore === "number" ? `${p.trustScore} / 100` : "N/A"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Match score</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 font-semibold text-brand-dark">
                        {typeof p.matchScore === "number" ? `${p.matchScore}%` : "Sign in for score"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Room type</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 text-ink">
                        {ROOM_TYPES[p.roomType] || p.roomType}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Suitable for</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 text-ink">
                        {GENDER_LABELS[p.genderPreference] || p.genderPreference}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Mess</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 text-ink">
                        {p.messAvailable ? "Available" : "Not available"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Verification</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5">
                        {p.host?.verificationStatus === "verified" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-verified">
                            <CheckIcon className="h-3 w-3" />
                            <span>Verified host</span>
                          </span>
                        ) : (
                          <span className="text-xs text-muted">Pending</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-muted">Amenities</td>
                    {items.map((p) => (
                      <td key={p._id} className="px-3 py-2.5 text-xs text-muted">
                        {p.amenities?.length ? p.amenities.join(", ") : "None listed"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}