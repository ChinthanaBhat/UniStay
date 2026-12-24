import { useEffect, useState } from "react";
import api, { errorMessage } from "../api/client";
import useAuth from "../hooks/useAuth";
import { formatRent, GENDER_LABELS } from "../utils/format";
import { CheckIcon, SearchIcon, UserIcon } from "../components/Icons";

const SLEEP_LABELS = {
  "early-riser": "Early riser",
  "night-owl": "Night owl",
  flexible: "Flexible sleep",
};

const STUDY_LABELS = {
  quiet: "Quiet study",
  group: "Group study",
  flexible: "Flexible study",
};

const MESS_LABELS = {
  required: "Mess required",
  optional: "Mess optional",
  none: "No mess",
};

function requestStatusClass(status) {
  if (status === "accepted") return "border-green-200 bg-green-50 text-verified";
  if (status === "declined") return "border-red-200 bg-red-50 text-red-700";
  return "border-amber-200 bg-amber-50 text-amber-800";
}

function tabClass(active) {
  return `rounded-btn px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-dark ${
    active
      ? "bg-brand text-white"
      : "border border-ink/15 bg-white text-ink hover:border-brand hover:text-brand-dark"
  }`;
}

export default function Roommates() {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;

  const [tab, setTab] = useState("browse");
  const [posts, setPosts] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);

  const [filters, setFilters] = useState({
    q: "",
    maxBudget: "",
    genderPreference: "",
    messPreference: "",
    sleepHabit: "",
    studyHabit: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({});

  const [form, setForm] = useState({
    title: "",
    location: "",
    college: "",
    budget: "",
    genderPreference: "any",
    messPreference: "optional",
    sleepHabit: "flexible",
    studyHabit: "flexible",
    moveInDate: "",
    notes: "",
  });

  const [connectTargetId, setConnectTargetId] = useState("");
  const [connectMessage, setConnectMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    const req =
      tab === "browse"
        ? api.get("/roommates", { params: appliedFilters })
        : tab === "requests"
          ? api.get("/roommates/requests")
          : null;

    if (!req) {
      return undefined;
    }

    req
      .then((res) => {
        if (cancelled) return;
        if (tab === "browse") {
          setPosts(res.data.posts || []);
        } else {
          setIncoming(res.data.incoming || []);
          setOutgoing(res.data.outgoing || []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    let intervalId = null;
    if (tab === "requests") {
      intervalId = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        api
          .get("/roommates/requests")
          .then((res) => {
            if (cancelled) return;
            setIncoming(res.data.incoming || []);
            setOutgoing(res.data.outgoing || []);
          })
          .catch(() => {});
      }, 15000);
    }

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [tab, appliedFilters]);

  function selectTab(next) {
    if (next === tab) return;
    setError("");
    setNotice("");
    setLoading(next !== "post");
    setTab(next);
  }

  function handleFilterSubmit(e) {
    e.preventDefault();
    const clean = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (String(v).trim()) clean[k] = String(v).trim();
    });
    setLoading(true);
    setError("");
    setAppliedFilters(clean);
  }

  function clearFilters() {
    setFilters({
      q: "",
      maxBudget: "",
      genderPreference: "",
      messPreference: "",
      sleepHabit: "",
      studyHabit: "",
    });
    setLoading(true);
    setAppliedFilters({});
  }

  async function handleCreatePost(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        budget: Number(form.budget),
      };
      const res = await api.post("/roommates", payload);
      setPosts((prev) => [res.data.post, ...prev]);
      setForm({
        title: "",
        location: "",
        college: "",
        budget: "",
        genderPreference: "any",
        messPreference: "optional",
        sleepHabit: "flexible",
        studyHabit: "flexible",
        moveInDate: "",
        notes: "",
      });
      setNotice("Roommate post published.");
      setTab("browse");
      setLoading(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeletePost(postId) {
    setError("");
    setNotice("");
    try {
      await api.delete(`/roommates/${postId}`);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      setNotice("Roommate post deleted.");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function handleSendConnect(postId) {
    if (connectMessage.trim().length < 5) {
      setError("Write a short intro (at least 5 characters) before sending.");
      return;
    }
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await api.post(`/roommates/${postId}/connect`, {
        message: connectMessage.trim(),
      });
      setConnectTargetId("");
      setConnectMessage("");
      setNotice("Connect request sent.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRespondRequest(requestId, status) {
    setError("");
    setNotice("");
    try {
      await api.patch(`/roommates/requests/${requestId}`, { status });
      const refreshed = await api.get("/roommates/requests");
      setIncoming(refreshed.data.incoming || []);
      setOutgoing(refreshed.data.outgoing || []);
      setNotice(`Connect request ${status}.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Verified students
          </p>
          <h1 className="mt-1 text-3xl font-bold text-ink">Roommate finder</h1>
          <p className="mt-1 text-sm text-muted">
            Post your budget, college, and lifestyle preferences, and connect with verified students.
          </p>
        </div>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-ink/10 pb-4" role="tablist" aria-label="Roommate finder sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "browse"}
          onClick={() => selectTab("browse")}
          className={tabClass(tab === "browse")}
        >
          Browse posts
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "post"}
          onClick={() => selectTab("post")}
          className={tabClass(tab === "post")}
        >
          Post a request
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "requests"}
          onClick={() => selectTab("requests")}
          className={tabClass(tab === "requests")}
        >
          Connect requests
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

      {tab === "browse" && (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <form onSubmit={handleFilterSubmit} className="ui-card space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Filter roommates</h2>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Clear
                </button>
              </div>

              <div>
                <label htmlFor="rm-q" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  College or location
                </label>
                <input
                  id="rm-q"
                  type="search"
                  value={filters.q}
                  onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                  placeholder="BIT, Basavanagudi, Pune..."
                  className="ui-input"
                />
              </div>

              <div>
                <label htmlFor="rm-budget" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Max budget (Rs.)
                </label>
                <input
                  id="rm-budget"
                  type="number"
                  min="0"
                  value={filters.maxBudget}
                  onChange={(e) => setFilters((f) => ({ ...f, maxBudget: e.target.value }))}
                  className="ui-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rm-gender" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Gender
                  </label>
                  <select
                    id="rm-gender"
                    value={filters.genderPreference}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, genderPreference: e.target.value }))
                    }
                    className="ui-input"
                  >
                    <option value="">Any</option>
                    <option value="male">Boys only</option>
                    <option value="female">Girls only</option>
                    <option value="any">Open to all</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="rm-mess" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Mess
                  </label>
                  <select
                    id="rm-mess"
                    value={filters.messPreference}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, messPreference: e.target.value }))
                    }
                    className="ui-input"
                  >
                    <option value="">Any</option>
                    <option value="required">Required</option>
                    <option value="optional">Optional</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rm-sleep" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Sleep habit
                  </label>
                  <select
                    id="rm-sleep"
                    value={filters.sleepHabit}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, sleepHabit: e.target.value }))
                    }
                    className="ui-input"
                  >
                    <option value="">Any</option>
                    <option value="early-riser">Early riser</option>
                    <option value="night-owl">Night owl</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="rm-study" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Study habit
                  </label>
                  <select
                    id="rm-study"
                    value={filters.studyHabit}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, studyHabit: e.target.value }))
                    }
                    className="ui-input"
                  >
                    <option value="">Any</option>
                    <option value="quiet">Quiet study</option>
                    <option value="group">Group study</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="ui-btn-primary w-full">
                <SearchIcon className="h-4 w-4" />
                <span>Apply filters</span>
              </button>
            </form>
          </aside>

          <div className="space-y-4 lg:col-span-8">
            {loading ? (
              <p className="text-sm text-muted">Loading roommate posts</p>
            ) : posts.length === 0 ? (
              <div className="ui-card p-6 text-sm text-muted">
                No roommate posts match right now. Switch to <strong>Post a request</strong> to create one.
              </div>
            ) : (
              <ul className="space-y-4">
                {posts.map((p) => {
                  const isOwn = String(p.student?._id) === String(currentUserId);
                  const connecting = connectTargetId === p._id;

                  return (
                    <li key={p._id} className="ui-card-interactive p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold text-ink">{p.title}</h2>
                            {p.student?.isVerified && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-verified">
                                <CheckIcon className="h-3 w-3" />
                                <span>Verified</span>
                              </span>
                            )}
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                            <UserIcon className="h-3.5 w-3.5 text-brand" />
                            <span>
                              {p.student?.name || "Student"} · {p.college} · {p.location}
                            </span>
                          </p>
                        </div>

                        <p className="font-heading text-lg font-bold text-ink">
                          {formatRent(p.budget)}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="ui-chip">
                          {GENDER_LABELS[p.genderPreference] || p.genderPreference}
                        </span>
                        <span className="ui-chip">
                          {MESS_LABELS[p.messPreference] || p.messPreference}
                        </span>
                        <span className="ui-chip">
                          {SLEEP_LABELS[p.sleepHabit] || p.sleepHabit}
                        </span>
                        <span className="ui-chip">
                          {STUDY_LABELS[p.studyHabit] || p.studyHabit}
                        </span>
                        {p.moveInDate && (
                          <span className="ui-chip">Move-in: {p.moveInDate}</span>
                        )}
                      </div>

                      {p.notes && (
                        <p className="mt-3 text-sm text-ink">{p.notes}</p>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2.5 border-t border-ink/10 pt-3">
                        {isOwn || user?.role === "admin" ? (
                          <button
                            type="button"
                            onClick={() => handleDeletePost(p._id)}
                            className="ui-btn-danger px-3 py-1.5 text-xs"
                          >
                            Delete post
                          </button>
                        ) : null}

                        {!isOwn && !connecting && (
                          <button
                            type="button"
                            onClick={() => {
                              setConnectTargetId(p._id);
                              setConnectMessage("");
                            }}
                            className="ui-btn-primary px-3.5 py-1.5 text-xs"
                          >
                            Send connect request
                          </button>
                        )}
                      </div>

                      {connecting && (
                        <div className="mt-3 space-y-2.5 rounded-btn border border-ink/10 bg-surface p-3.5">
                          <label
                            htmlFor={`connect-${p._id}`}
                            className="text-xs font-semibold text-ink"
                          >
                            Introduce yourself
                          </label>
                          <textarea
                            id={`connect-${p._id}`}
                            rows={2}
                            minLength={5}
                            maxLength={500}
                            value={connectMessage}
                            onChange={(e) => setConnectMessage(e.target.value)}
                            placeholder="Share your course, move-in month, and why you think you would match"
                            className="ui-input mt-0"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleSendConnect(p._id)}
                              className="ui-btn-primary px-3.5 py-1.5 text-xs"
                            >
                              {submitting ? "Sending" : "Send request"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConnectTargetId("")}
                              className="ui-btn-outline px-3.5 py-1.5 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === "post" && (
        <form onSubmit={handleCreatePost} className="ui-card mx-auto max-w-2xl space-y-4 p-6">
          <h2 className="text-xl font-bold text-ink">Post a roommate request</h2>

          <div>
            <label htmlFor="post-title" className="text-sm font-semibold text-ink">
              Title
            </label>
            <input
              id="post-title"
              type="text"
              required
              minLength={4}
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="For example: Looking for 1 roommate near BIT Basavanagudi"
              className="ui-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-location" className="text-sm font-semibold text-ink">
                Preferred location
              </label>
              <input
                id="post-location"
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="Basavanagudi / VV Puram"
                className="ui-input"
              />
            </div>

            <div>
              <label htmlFor="post-college" className="text-sm font-semibold text-ink">
                College
              </label>
              <input
                id="post-college"
                type="text"
                required
                value={form.college}
                onChange={(e) => setForm((f) => ({ ...f, college: e.target.value }))}
                placeholder="BIT Bangalore"
                className="ui-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-budget" className="text-sm font-semibold text-ink">
                Monthly budget (Rs.)
              </label>
              <input
                id="post-budget"
                type="number"
                min="0"
                required
                value={form.budget}
                onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
                className="ui-input"
              />
            </div>

            <div>
              <label htmlFor="post-movein" className="text-sm font-semibold text-ink">
                Expected move-in (optional)
              </label>
              <input
                id="post-movein"
                type="text"
                maxLength={40}
                value={form.moveInDate}
                onChange={(e) => setForm((f) => ({ ...f, moveInDate: e.target.value }))}
                placeholder="July 2027"
                className="ui-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-gender" className="text-sm font-semibold text-ink">
                Gender preference
              </label>
              <select
                id="post-gender"
                value={form.genderPreference}
                onChange={(e) =>
                  setForm((f) => ({ ...f, genderPreference: e.target.value }))
                }
                className="ui-input"
              >
                <option value="any">Open to all</option>
                <option value="male">Boys only</option>
                <option value="female">Girls only</option>
              </select>
            </div>

            <div>
              <label htmlFor="post-mess" className="text-sm font-semibold text-ink">
                Mess preference
              </label>
              <select
                id="post-mess"
                value={form.messPreference}
                onChange={(e) =>
                  setForm((f) => ({ ...f, messPreference: e.target.value }))
                }
                className="ui-input"
              >
                <option value="optional">Optional</option>
                <option value="required">Mess required</option>
                <option value="none">No mess</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-sleep" className="text-sm font-semibold text-ink">
                Sleep habit
              </label>
              <select
                id="post-sleep"
                value={form.sleepHabit}
                onChange={(e) => setForm((f) => ({ ...f, sleepHabit: e.target.value }))}
                className="ui-input"
              >
                <option value="flexible">Flexible</option>
                <option value="early-riser">Early riser</option>
                <option value="night-owl">Night owl</option>
              </select>
            </div>

            <div>
              <label htmlFor="post-study" className="text-sm font-semibold text-ink">
                Study habit
              </label>
              <select
                id="post-study"
                value={form.studyHabit}
                onChange={(e) => setForm((f) => ({ ...f, studyHabit: e.target.value }))}
                className="ui-input"
              >
                <option value="flexible">Flexible</option>
                <option value="quiet">Quiet study</option>
                <option value="group">Group study</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="post-notes" className="text-sm font-semibold text-ink">
              Additional notes (optional)
            </label>
            <textarea
              id="post-notes"
              rows={3}
              maxLength={600}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Course, branch, cleanliness preferences, etc."
              className="ui-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="ui-btn-primary w-full">
            {submitting ? "Posting" : "Publish roommate post"}
          </button>
        </form>
      )}

      {tab === "requests" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="ui-card space-y-4 p-5">
            <h2 className="text-lg font-bold text-ink">Incoming requests</h2>
            {loading ? (
              <p className="text-sm text-muted">Loading requests</p>
            ) : incoming.length === 0 ? (
              <p className="text-sm text-muted">No incoming connect requests yet.</p>
            ) : (
              <ul className="space-y-3">
                {incoming.map((r) => (
                  <li key={r._id} className="rounded-btn border border-ink/10 bg-surface p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">
                          {r.sender?.name || "Student"}
                        </p>
                        <p className="text-xs text-muted">
                          For: {r.post?.title || "Roommate post"}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${requestStatusClass(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-ink">{r.message}</p>

                    {r.status === "accepted" && r.sender?.email && (
                      <p className="mt-2 text-xs font-semibold text-verified">
                        Contact email: {r.sender.email}
                      </p>
                    )}

                    {r.status === "pending" && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(r._id, "accepted")}
                          className="ui-btn-primary px-3 py-1.5 text-xs"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(r._id, "declined")}
                          className="ui-btn-danger px-3 py-1.5 text-xs"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="ui-card space-y-4 p-5">
            <h2 className="text-lg font-bold text-ink">Sent requests</h2>
            {loading ? (
              <p className="text-sm text-muted">Loading requests</p>
            ) : outgoing.length === 0 ? (
              <p className="text-sm text-muted">You have not sent any connect requests yet.</p>
            ) : (
              <ul className="space-y-3">
                {outgoing.map((r) => (
                  <li key={r._id} className="rounded-btn border border-ink/10 bg-surface p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">
                          To: {r.recipient?.name || "Student"}
                        </p>
                        <p className="text-xs text-muted">
                          {r.post?.title || "Roommate post"}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${requestStatusClass(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-ink">{r.message}</p>
                    {r.status === "accepted" && r.recipient?.email && (
                      <p className="mt-2 text-xs font-semibold text-verified">
                        Contact email: {r.recipient.email}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

