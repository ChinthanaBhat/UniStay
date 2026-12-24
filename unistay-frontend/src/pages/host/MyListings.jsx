import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api, { errorMessage } from "../../api/client";
import { formatRent, imageUrl } from "../../utils/format";
import { CheckIcon } from "../../components/Icons";

const STATUS_LABELS = {
  pending: "Pending review",
  active: "Active",
  rejected: "Rejected",
};

function badgeClass(status) {
  if (status === "active" || status === "verified") {
    return "border-green-200 bg-green-50 text-verified";
  }
  if (status === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
}

export default function MyListings() {
  const location = useLocation();
  const [listings, setListings] = useState([]);
  const [hostProfile, setHostProfile] = useState(null);
  const [idFile, setIdFile] = useState(null);
  const [uploadingId, setUploadingId] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.message || "");

  const load = useCallback(async () => {
    setError("");
    try {
      const [listingsRes, hostRes] = await Promise.all([
        api.get("/listings/mine"),
        api.get("/host/profile").catch(() => ({ data: { host: null } })),
      ]);
      setListings(listingsRes.data.properties);
      setHostProfile(hostRes.data.host);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount; load() is also reused after uploads and deletes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function handleIdUpload(e) {
    e.preventDefault();
    if (!idFile) {
      setError("Select a JPG, PNG, or WebP ID image first.");
      return;
    }
    setUploadingId(true);
    setError("");
    setNotice("");
    const data = new FormData();
    data.append("idDocument", idFile);
    try {
      const res = await api.post("/host/id-document", data);
      setHostProfile(res.data.host);
      setIdFile(null);
      e.target.reset();
      setNotice("ID image uploaded for manual admin verification.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploadingId(false);
    }
  }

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
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Host workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold text-ink">My listings</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            New and edited listings are reviewed by an admin before they appear to students.
          </p>
        </div>

        <Link to="/host/listings/new" className="ui-btn-primary">
          Add a listing
        </Link>
      </div>

      <div aria-live="polite">
        {notice && (
          <p className="ui-card border-brand/25 bg-brand-soft/40 p-3.5 text-sm text-ink">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>

      {hostProfile && (
        <div className="ui-card p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-bold text-ink">Host verification</h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass(
                    hostProfile.verificationStatus
                  )}`}
                >
                  {hostProfile.verificationStatus === "verified" && (
                    <CheckIcon className="h-3 w-3" />
                  )}
                  <span>{hostProfile.verificationStatus}</span>
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Upload an ID image for manual admin verification. ID numbers are never stored.
              </p>
              {hostProfile.verificationStatus === "rejected" && hostProfile.rejectionReason && (
                <p className="mt-1.5 text-xs text-red-700">
                  Rejection reason: {hostProfile.rejectionReason}
                </p>
              )}
              {hostProfile.idDocumentUrl && (
                <p className="mt-1.5 text-xs">
                  <a
                    href={hostProfile.idDocumentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand underline hover:text-brand-dark"
                  >
                    View uploaded ID image
                  </a>
                </p>
              )}
            </div>

            <form onSubmit={handleIdUpload} className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="idDocument" className="sr-only">
                Upload ID image
              </label>
              <input
                id="idDocument"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                className="text-xs text-muted"
              />
              <button
                type="submit"
                disabled={uploadingId}
                className="ui-btn-outline px-3.5 py-2 text-xs"
              >
                {uploadingId
                  ? "Uploading"
                  : hostProfile.idDocumentUrl
                    ? "Replace ID image"
                    : "Upload ID image"}
              </button>
            </form>
          </div>
        </div>
      )}

      {loading && <p className="text-sm text-muted">Loading your listings</p>}

      {!loading && listings.length === 0 && !error && (
        <div className="ui-card p-6 text-sm text-muted">
          You have no listings yet. Click <strong>Add a listing</strong> to publish your first property.
        </div>
      )}

      {!loading && listings.length > 0 && (
        <div className="ui-card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5">Listing</th>
                <th className="px-5 py-3.5">Rent</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {listings.map((l) => (
                <tr key={l._id} className="hover:bg-surface/60">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3.5">
                      {l.images?.[0] ? (
                        <img
                          src={imageUrl(l.images[0].url, 200)}
                          alt={`Photo of ${l.title}`}
                          className="h-14 w-20 shrink-0 rounded-btn object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-btn bg-surface text-xs text-muted">
                          No photo
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-ink">{l.title}</p>
                        <p className="line-clamp-1 text-xs text-muted">{l.address}</p>
                        {l.status === "rejected" && l.rejectionReason && (
                          <p className="mt-1 text-xs text-red-700">
                            Reason: {l.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-semibold text-ink">
                    {formatRent(l.rent)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClass(
                        l.status
                      )}`}
                    >
                      {STATUS_LABELS[l.status] || l.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      <Link to={`/listings/${l._id}`} className="ui-btn-outline px-3 py-1.5 text-xs">
                        View
                      </Link>
                      <Link to={`/host/listings/${l._id}/edit`} className="ui-btn-primary px-3 py-1.5 text-xs">
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(l)}
                        className="ui-btn-danger px-3 py-1.5 text-xs"
                      >
                        Delete
                      </button>
                    </div>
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