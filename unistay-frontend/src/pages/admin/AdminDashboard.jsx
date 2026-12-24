import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../api/client";
import useAuth from "../../hooks/useAuth";
import ListingsMap from "../../components/ListingsMap";
import TrendBars from "../../components/TrendBars";
import { formatRent, GENDER_LABELS, ROOM_TYPES } from "../../utils/format";
import {
  BuildingIcon,
  CheckIcon,
  SearchIcon,
  ShieldCheckIcon,
  UserIcon,
} from "../../components/Icons";

const LISTING_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "rejected", label: "Rejected" },
];

const HOST_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

const USER_ROLES = [
  { value: "", label: "All roles" },
  { value: "student", label: "Students" },
  { value: "host", label: "Hosts" },
  { value: "admin", label: "Admins" },
];

function tabClass(active) {
  return `rounded-btn px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-dark ${
    active
      ? "bg-brand text-white"
      : "border border-ink/15 bg-white text-ink hover:border-brand hover:text-brand-dark"
  }`;
}

function statusBadgeClass(status) {
  if (status === "active" || status === "verified") {
    return "border-green-200 bg-green-50 text-verified";
  }
  if (status === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
}

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [section, setSection] = useState("listings");
  const [listingStatus, setListingStatus] = useState("pending");
  const [hostStatus, setHostStatus] = useState("pending");
  const [userRole, setUserRole] = useState("");
  const [userSearchInput, setUserSearchInput] = useState("");
  const [userSearch, setUserSearch] = useState("");

  const [analytics, setAnalytics] = useState(null);
  const [trends, setTrends] = useState([]);
  const [listings, setListings] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [reports, setReports] = useState([]);

  const [campusForm, setCampusForm] = useState({
    name: "",
    shortNames: "",
    area: "",
    city: "Bengaluru",
    latitude: "12.9538",
    longitude: "77.5737",
  });
  const [osmCampusHits, setOsmCampusHits] = useState([]);
  const [osmSearching, setOsmSearching] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  function refreshAnalytics() {
    api
      .get("/admin/analytics")
            .then((res) => {
        setAnalytics(res.data.analytics);
        setTrends(res.data.trends || []);
      })
      .catch(() => null);
  }

  useEffect(() => {
    let cancelled = false;
    api
      .get("/admin/analytics")
      .then((res) => {
                if (cancelled) return;
        setAnalytics(res.data.analytics);
        setTrends(res.data.trends || []);
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let req;

    if (section === "listings") {
      req = api.get("/admin/listings", { params: { status: listingStatus } });
    } else if (section === "hosts") {
      req = api.get("/admin/hosts", { params: { verificationStatus: hostStatus } });
    } else if (section === "users") {
      req = api.get("/admin/users", { params: { role: userRole, search: userSearch } });
    } else if (section === "campuses") {
      req = api.get("/admin/campuses");
    } else {
      req = api.get("/admin/reports");
    }

    req
      .then((res) => {
        if (cancelled) return;
        if (section === "listings") setListings(res.data.properties || []);
        else if (section === "hosts") setHosts(res.data.hosts || []);
        else if (section === "users") setUsers(res.data.users || []);
        else if (section === "campuses") setCampuses(res.data.campuses || []);
        else setReports(res.data.reports || []);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [section, listingStatus, hostStatus, userRole, userSearch]);

  function selectSection(nextSection) {
    if (nextSection === section) return;
    setNotice("");
    setError("");
    setRejectTarget(null);
    setRejectReason("");
    setLoading(true);
    setSection(nextSection);
  }

  function selectListingStatus(nextStatus) {
    if (nextStatus === listingStatus) return;
    setNotice("");
    setError("");
    setRejectTarget(null);
    setRejectReason("");
    setLoading(true);
    setListingStatus(nextStatus);
  }

  function selectHostStatus(nextStatus) {
    if (nextStatus === hostStatus) return;
    setNotice("");
    setError("");
    setRejectTarget(null);
    setRejectReason("");
    setLoading(true);
    setHostStatus(nextStatus);
  }

  function selectUserRole(nextRole) {
    if (nextRole === userRole) return;
    setNotice("");
    setError("");
    setLoading(true);
    setUserRole(nextRole);
  }

  function handleUserSearchSubmit(e) {
    e.preventDefault();
    const trimmed = userSearchInput.trim();
    if (trimmed === userSearch) return;
    setNotice("");
    setError("");
    setLoading(true);
    setUserSearch(trimmed);
  }

  async function handleListingStatus(listing, nextStatus, reason = "") {
    setBusyId(listing._id);
    setError("");
    setNotice("");
    try {
      await api.patch(`/admin/listings/${listing._id}/status`, {
        status: nextStatus,
        ...(nextStatus === "rejected" && reason ? { rejectionReason: reason } : {}),
      });
      setListings((prev) => prev.filter((item) => item._id !== listing._id));
      setRejectTarget(null);
      setRejectReason("");
      setNotice(`"${listing.title}" marked as ${nextStatus}.`);
      refreshAnalytics();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleHostVerification(host, nextStatus, reason = "") {
    setBusyId(host._id);
    setError("");
    setNotice("");
    try {
      await api.patch(`/admin/hosts/${host._id}/verify`, {
        verificationStatus: nextStatus,
        ...(nextStatus === "rejected" && reason ? { rejectionReason: reason } : {}),
      });
      setHosts((prev) => prev.filter((item) => item._id !== host._id));
      setRejectTarget(null);
      setRejectReason("");
      const hostName = host.user?.name || "Host";
      setNotice(`${hostName} marked as ${nextStatus}.`);
      refreshAnalytics();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleUserStatusToggle(targetUser) {
    const nextActive = targetUser.isActive === false;
    setBusyId(targetUser._id);
    setError("");
    setNotice("");
    try {
      const res = await api.patch(`/admin/users/${targetUser._id}/status`, {
        isActive: nextActive,
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? res.data.user : u))
      );
      setNotice(
        `${targetUser.name} is now ${nextActive ? "active" : "deactivated"}.`
      );
      refreshAnalytics();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  async function lookupCampusOsm() {
    const q = campusForm.name.trim() || campusForm.area.trim();
    if (q.length < 2) {
      setError("Enter a college or area name first to look it up on OpenStreetMap.");
      return;
    }
    setOsmSearching(true);
    setError("");
    try {
      const res = await api.get("/places/search", { params: { q } });
      setOsmCampusHits(res.data.places || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setOsmSearching(false);
    }
  }

  async function handleAddCampus(e) {
    e.preventDefault();
    setBusyId("add-campus");
    setError("");
    setNotice("");
    try {
      const payload = {
        name: campusForm.name.trim(),
        shortNames: campusForm.shortNames
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        area: campusForm.area.trim(),
        city: campusForm.city.trim() || "Bengaluru",
        latitude: Number(campusForm.latitude),
        longitude: Number(campusForm.longitude),
      };
      const res = await api.post("/admin/campuses", payload);
      setCampuses((prev) => [...prev, res.data.campus]);
      setCampusForm({
        name: "",
        shortNames: "",
        area: "",
        city: "Bengaluru",
        latitude: "12.9538",
        longitude: "77.5737",
      });
      setOsmCampusHits([]);
      setNotice(`Added "${res.data.campus.name}" to the campus directory.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleDeleteCampus(campus) {
    if (!window.confirm(`Remove "${campus.name}" from the campus directory?`)) return;
    setBusyId(campus._id);
    setError("");
    setNotice("");
    try {
      await api.delete(`/admin/campuses/${campus._id}`);
      setCampuses((prev) => prev.filter((c) => c._id !== campus._id));
      setNotice(`Removed "${campus.name}".`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleReportToggle(report) {
    const nextStatus = report.status === "open" ? "resolved" : "open";
    setBusyId(report._id);
    setError("");
    setNotice("");
    try {
      const res = await api.patch(`/admin/reports/${report._id}`, { status: nextStatus });
      setReports((prev) =>
        prev.map((r) => (r._id === report._id ? { ...r, status: res.data.report.status } : r))
      );
      setNotice(`Report marked as ${nextStatus}.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  const currentUserId = currentUser?.id || currentUser?._id;

  return (
    <section className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">
          Administration
        </p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Admin dashboard</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Monitor platform totals, moderate property listings, verify host accounts, and manage users.
        </p>
      </header>

      {analytics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Platform analytics">
          <div className="ui-card p-6">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase tracking-wider">Total listings</span>
              <BuildingIcon className="h-5 w-5 text-brand" />
            </div>
            <p className="mt-3 font-heading text-4xl font-bold text-ink">
              {analytics.totalListings}
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {analytics.activeListings} active · {analytics.rejectedListings} rejected
            </p>
          </div>

          <div className="ui-card p-6">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending listings</span>
              <BuildingIcon className="h-5 w-5 text-amber-700" />
            </div>
            <p className="mt-3 font-heading text-4xl font-bold text-brand">
              {analytics.pendingListings}
            </p>
            <p className="mt-1.5 text-xs text-muted">Waiting for approval</p>
          </div>

          <div className="ui-card p-6">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase tracking-wider">Active users</span>
              <UserIcon className="h-5 w-5 text-brand" />
            </div>
            <p className="mt-3 font-heading text-4xl font-bold text-ink">
              {analytics.activeUsers}
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {analytics.studentsCount} students · {analytics.hostsCount} hosts
            </p>
          </div>

          <div className="ui-card p-6">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending hosts</span>
              <ShieldCheckIcon className="h-5 w-5 text-verified" />
            </div>
            <p className="mt-3 font-heading text-4xl font-bold text-ink">
              {analytics.pendingHosts}
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {analytics.verifiedHosts} verified hosts
            </p>
          </div>
        </div>
      )}
      {trends.length > 0 && <TrendBars trends={trends} />}
      <div className="flex flex-wrap gap-2 border-b border-ink/10 pb-4" role="tablist" aria-label="Admin sections">
        <Link to="/admin/student-approvals" className={tabClass(false)}>        
         Student approvals
       </Link>
        <button
          type="button"
          role="tab"
          aria-selected={section === "listings"}
          onClick={() => selectSection("listings")}
          className={tabClass(section === "listings")}
        >
          Listings moderation
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "hosts"}
          onClick={() => selectSection("hosts")}
          className={tabClass(section === "hosts")}
        >
          Host verification
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "users"}
          onClick={() => selectSection("users")}
          className={tabClass(section === "users")}
        >
          User management
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "campuses"}
          onClick={() => selectSection("campuses")}
          className={tabClass(section === "campuses")}
        >
          Campus directory
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "reports"}
          onClick={() => selectSection("reports")}
          className={tabClass(section === "reports")}
        >
          Reports
        </button>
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

      {section === "listings" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-ink">Status:</span>
            {LISTING_STATUSES.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => selectListingStatus(opt.value)}
                className={listingStatus === opt.value ? "ui-chip-active" : "ui-chip"}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-muted">Loading listings</p>
          ) : listings.length === 0 ? (
            <div className="ui-card p-6 text-sm text-muted">
              No {listingStatus} listings found.
            </div>
          ) : (
            <div className="ui-card overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3.5">Property</th>
                    <th className="px-5 py-3.5">Details &amp; Rent</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 align-top">
                  {listings.map((l) => {
                    const isBusy = busyId === l._id;
                    const isRejecting =
                      rejectTarget?.type === "listing" && rejectTarget?.id === l._id;

                    return (
                      <Fragment key={l._id}>
                        <tr className="hover:bg-surface/50">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">{l.title}</p>
                            <p className="mt-0.5 text-xs text-muted">{l.address}</p>
                            <p className="mt-1 text-xs text-muted">
                              Host: {l.host?.verificationStatus || "unknown"}
                            </p>
                            {l.status === "rejected" && l.rejectionReason && (
                              <p className="mt-1 text-xs text-red-700">
                                Reason: {l.rejectionReason}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">{formatRent(l.rent)}</p>
                            <p className="mt-0.5 text-xs text-muted">
                              {ROOM_TYPES[l.roomType] || l.roomType} ·{" "}
                              {GENDER_LABELS[l.genderPreference] || l.genderPreference} ·{" "}
                              {l.messAvailable ? "Mess" : "No mess"}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusBadgeClass(
                                l.status
                              )}`}
                            >
                              {l.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-2">
                              {l.status !== "active" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleListingStatus(l, "active")}
                                  className="ui-btn-primary px-3 py-1.5 text-xs"
                                >
                                  {isBusy ? "Saving" : "Approve"}
                                </button>
                              )}
                              {l.status !== "rejected" && !isRejecting && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectTarget({ type: "listing", id: l._id });
                                    setRejectReason("");
                                  }}
                                  className="ui-btn-danger px-3 py-1.5 text-xs"
                                >
                                  Reject
                                </button>
                              )}
                              <Link
                                to={`/listings/${l._id}`}
                                className="ui-btn-outline px-3 py-1.5 text-xs"
                              >
                                Preview
                              </Link>
                            </div>
                          </td>
                        </tr>

                        {isRejecting && (
                          <tr className="bg-red-50/50">
                            <td colSpan={4} className="px-5 py-4">
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <div className="flex-1">
                                  <label
                                    htmlFor={`reject-listing-${l._id}`}
                                    className="text-xs font-semibold text-ink"
                                  >
                                    Optional rejection reason
                                  </label>
                                  <input
                                    id={`reject-listing-${l._id}`}
                                    type="text"
                                    maxLength={500}
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder="For example: Photos or address are unclear"
                                    className="ui-input"
                                  />
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleListingStatus(l, "rejected", rejectReason.trim())
                                    }
                                    className="ui-btn-danger px-3 py-2 text-xs"
                                  >
                                    {isBusy ? "Saving" : "Confirm rejection"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setRejectTarget(null);
                                      setRejectReason("");
                                    }}
                                    className="ui-btn-outline px-3 py-2 text-xs"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === "hosts" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-ink">Verification:</span>
            {HOST_STATUSES.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => selectHostStatus(opt.value)}
                className={hostStatus === opt.value ? "ui-chip-active" : "ui-chip"}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-muted">Loading hosts</p>
          ) : hosts.length === 0 ? (
            <div className="ui-card p-6 text-sm text-muted">
              No {hostStatus} hosts found.
            </div>
          ) : (
            <div className="ui-card overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3.5">Host</th>
                    <th className="px-5 py-3.5">Phone &amp; ID</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 align-top">
                  {hosts.map((h) => {
                    const isBusy = busyId === h._id;
                    const isRejecting =
                      rejectTarget?.type === "host" && rejectTarget?.id === h._id;

                    return (
                      <Fragment key={h._id}>
                        <tr className="hover:bg-surface/50">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">
                              {h.user?.name || "Unknown host"}
                            </p>
                            <p className="text-xs text-muted">
                              {h.user?.email || "No email on record"}
                            </p>
                            {h.verificationStatus === "rejected" && h.rejectionReason && (
                              <p className="mt-1 text-xs text-red-700">
                                Reason: {h.rejectionReason}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-muted">
                            <p>{h.contactPhone || "Not provided"}</p>
                            {h.idDocumentUrl ? (
                              <a
                                href={h.idDocumentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-block text-xs font-semibold text-brand underline hover:text-brand-dark"
                              >
                                View uploaded ID
                              </a>
                            ) : (
                              <p className="mt-1 text-xs text-muted">No ID uploaded</p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusBadgeClass(
                                h.verificationStatus
                              )}`}
                            >
                              {h.verificationStatus === "verified" && (
                                <CheckIcon className="h-3 w-3" />
                              )}
                              <span>{h.verificationStatus}</span>
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-2">
                              {h.verificationStatus !== "verified" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleHostVerification(h, "verified")}
                                  className="ui-btn-primary px-3 py-1.5 text-xs"
                                >
                                  {isBusy ? "Saving" : "Verify host"}
                                </button>
                              )}
                              {h.verificationStatus !== "rejected" && !isRejecting && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectTarget({ type: "host", id: h._id });
                                    setRejectReason("");
                                  }}
                                  className="ui-btn-danger px-3 py-1.5 text-xs"
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {isRejecting && (
                          <tr className="bg-red-50/50">
                            <td colSpan={4} className="px-5 py-4">
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <div className="flex-1">
                                  <label
                                    htmlFor={`reject-host-${h._id}`}
                                    className="text-xs font-semibold text-ink"
                                  >
                                    Optional rejection reason
                                  </label>
                                  <input
                                    id={`reject-host-${h._id}`}
                                    type="text"
                                    maxLength={500}
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder="For example: Contact details could not be confirmed"
                                    className="ui-input"
                                  />
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleHostVerification(h, "rejected", rejectReason.trim())
                                    }
                                    className="ui-btn-danger px-3 py-2 text-xs"
                                  >
                                    {isBusy ? "Saving" : "Confirm rejection"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setRejectTarget(null);
                                      setRejectReason("");
                                    }}
                                    className="ui-btn-outline px-3 py-2 text-xs"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === "users" && (
        <div className="space-y-4">
          <div className="ui-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {USER_ROLES.map((opt) => (
                <button
                  key={opt.value || "all"}
                  type="button"
                  onClick={() => selectUserRole(opt.value)}
                  className={userRole === opt.value ? "ui-chip-active" : "ui-chip"}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleUserSearchSubmit} className="flex gap-2">
              <label htmlFor="admin-user-search" className="sr-only">
                Search users by name or email
              </label>
              <input
                id="admin-user-search"
                type="search"
                value={userSearchInput}
                onChange={(e) => setUserSearchInput(e.target.value)}
                placeholder="Search name or email"
                className="ui-input mt-0 w-56"
              />
              <button type="submit" className="ui-btn-primary">
                <SearchIcon className="h-4 w-4" />
                <span>Search</span>
              </button>
            </form>
          </div>

          {loading ? (
            <p className="text-sm text-muted">Loading users</p>
          ) : users.length === 0 ? (
            <div className="ui-card p-6 text-sm text-muted">
              No matching users found.
            </div>
          ) : (
            <div className="ui-card overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {users.map((u) => {
                    const isSelf = String(u._id) === String(currentUserId);
                    const active = u.isActive !== false;
                    const isBusy = busyId === u._id;

                    return (
                      <tr key={u._id} className="hover:bg-surface/50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-ink">{u.name}</p>
                          <p className="text-xs text-muted">{u.email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold uppercase text-brand-dark">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                active
                                  ? "border-green-200 bg-green-50 text-verified"
                                  : "border-red-200 bg-red-50 text-red-700"
                              }`}
                            >
                              {active ? "Active" : "Deactivated"}
                            </span>
                            {u.isVerified && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-verified">
                                <CheckIcon className="h-3 w-3" />
                                <span>Verified</span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {isSelf ? (
                            <span className="text-xs font-semibold text-muted">
                              Current admin
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUserStatusToggle(u)}
                              className={active ? "ui-btn-danger px-3 py-1.5 text-xs" : "ui-btn-primary px-3 py-1.5 text-xs"}
                            >
                              {isBusy ? "Saving" : active ? "Deactivate" : "Activate"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === "campuses" && (
        <div className="space-y-6">
          <form onSubmit={handleAddCampus} className="ui-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-ink">Add campus or area</h2>
              <button
                type="button"
                disabled={osmSearching}
                onClick={lookupCampusOsm}
                className="ui-btn-outline px-3 py-1.5 text-xs"
              >
                {osmSearching ? "Looking up" : "Lookup coordinates via OpenStreetMap"}
              </button>
            </div>

            {osmCampusHits.length > 0 && (
              <ul className="space-y-1.5">
                {osmCampusHits.slice(0, 4).map((hit, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => {
                        setCampusForm((f) => ({
                          ...f,
                          latitude: hit.latitude.toFixed(6),
                          longitude: hit.longitude.toFixed(6),
                        }));
                        setOsmCampusHits([]);
                      }}
                      className="w-full rounded-btn border border-ink/15 bg-surface px-3 py-1.5 text-left text-xs font-medium text-ink hover:border-brand"
                    >
                      {hit.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="camp-name" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  College name
                </label>
                <input
                  id="camp-name"
                  type="text"
                  required
                  value={campusForm.name}
                  onChange={(e) => setCampusForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="IIT Bombay"
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor="camp-short" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Short names (comma)
                </label>
                <input
                  id="camp-short"
                  type="text"
                  value={campusForm.shortNames}
                  onChange={(e) => setCampusForm((f) => ({ ...f, shortNames: e.target.value }))}
                  placeholder="IITB, Powai"
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor="camp-area" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Area
                </label>
                <input
                  id="camp-area"
                  type="text"
                  required
                  value={campusForm.area}
                  onChange={(e) => setCampusForm((f) => ({ ...f, area: e.target.value }))}
                  placeholder="Powai"
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor="camp-city" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  City
                </label>
                <input
                  id="camp-city"
                  type="text"
                  required
                  value={campusForm.city}
                  onChange={(e) => setCampusForm((f) => ({ ...f, city: e.target.value }))}
                  className="ui-input"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="camp-lat" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Latitude
                </label>
                <input
                  id="camp-lat"
                  type="number"
                  step="any"
                  required
                  value={campusForm.latitude}
                  onChange={(e) => setCampusForm((f) => ({ ...f, latitude: e.target.value }))}
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor="camp-lng" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Longitude
                </label>
                <input
                  id="camp-lng"
                  type="number"
                  step="any"
                  required
                  value={campusForm.longitude}
                  onChange={(e) => setCampusForm((f) => ({ ...f, longitude: e.target.value }))}
                  className="ui-input"
                />
              </div>
            </div>

            <ListingsMap
              pickerPosition={[
                Number(campusForm.latitude) || 12.9538,
                Number(campusForm.longitude) || 77.5737,
              ]}
              onSelectLocation={(pickedLat, pickedLng) =>
                setCampusForm((f) => ({
                  ...f,
                  latitude: pickedLat.toFixed(6),
                  longitude: pickedLng.toFixed(6),
                }))
              }
            />

            <button
              type="submit"
              disabled={busyId === "add-campus"}
              className="ui-btn-primary"
            >
              {busyId === "add-campus" ? "Saving" : "Save campus"}
            </button>
          </form>

          {loading ? (
            <p className="text-sm text-muted">Loading campuses</p>
          ) : campuses.length === 0 ? (
            <div className="ui-card p-6 text-sm text-muted">No campuses in directory.</div>
          ) : (
            <div className="ui-card overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3.5">College</th>
                    <th className="px-5 py-3.5">Area &amp; City</th>
                    <th className="px-5 py-3.5">Coordinates</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {campuses.map((c) => (
                    <tr key={c._id} className="hover:bg-surface/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{c.name}</p>
                        {c.shortNames?.length > 0 && (
                          <p className="text-xs text-muted">{c.shortNames.join(", ")}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-muted">
                        {c.area}, {c.city || "Bengaluru"}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted">
                        {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={busyId === c._id}
                          onClick={() => handleDeleteCampus(c)}
                          className="ui-btn-danger px-3 py-1.5 text-xs"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === "reports" && (
        <div className="space-y-4">
          {loading ? (
            <p className="text-sm text-muted">Loading reports</p>
          ) : reports.length === 0 ? (
            <div className="ui-card p-6 text-sm text-muted">No listing reports submitted.</div>
          ) : (
            <div className="ui-card overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3.5">Listing &amp; Reporter</th>
                    <th className="px-5 py-3.5">Reason</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {reports.map((r) => (
                    <tr key={r._id} className="hover:bg-surface/50">
                      <td className="px-5 py-4">
                        {r.property ? (
                          <Link
                            to={`/listings/${r.property._id}`}
                            className="font-semibold text-brand hover:underline"
                          >
                            {r.property.title}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink">Deleted listing</span>
                        )}
                        <p className="text-xs text-muted">
                          By {r.reporter?.name || "User"} ({r.reporter?.email || ""})
                        </p>
                      </td>
                      <td className="max-w-xs px-5 py-4 text-ink">{r.reason}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            r.status === "resolved"
                              ? "border-green-200 bg-green-50 text-verified"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={busyId === r._id}
                          onClick={() => handleReportToggle(r)}
                          className="ui-btn-outline px-3 py-1.5 text-xs"
                        >
                          {r.status === "open" ? "Mark resolved" : "Reopen"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
