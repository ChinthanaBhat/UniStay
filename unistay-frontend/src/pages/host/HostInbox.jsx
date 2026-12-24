import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../api/client";
import { formatRent } from "../../utils/format";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "responded", label: "Responded" },
  { value: "closed", label: "Closed" },
];

function statusClass(status) {
  if (status === "responded") {
    return "border-green-200 bg-green-50 text-verified";
  }
  if (status === "closed") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
}

export default function HostInbox() {
  const [inquiries, setInquiries] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let cancelled = false;
    function fetchInbox() {
      api
        .get("/inquiries/host")
        .then((res) => {
          if (!cancelled) setInquiries(res.data.inquiries || []);
        })
        .catch((err) => {
          if (!cancelled) setError(errorMessage(err));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    fetchInbox();
    const timer = setInterval(() => {
      if (!document.hidden) fetchInbox();
    }, 15000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  function setDraft(id, text) {
    setDrafts((prev) => ({ ...prev, [id]: text }));
  }

  async function handleReply(inquiry, nextStatus) {
    const replyText = (drafts[inquiry._id] ?? inquiry.hostReply ?? "").trim();
    if (nextStatus === "responded" && replyText.length < 2) {
      setError("Write a short reply before sending.");
      return;
    }

    setBusyId(inquiry._id);
    setError("");
    setNotice("");
    try {
      const res = await api.patch(`/inquiries/${inquiry._id}/reply`, {
        status: nextStatus,
        hostReply: replyText,
      });
      setInquiries((prev) =>
        prev.map((item) =>
          item._id === inquiry._id
            ? {
                ...item,
                status: res.data.inquiry.status,
                hostReply: res.data.inquiry.hostReply,
                respondedAt: res.data.inquiry.respondedAt,
              }
            : item
        )
      );
      setNotice(
        nextStatus === "responded"
          ? "Reply sent to student."
          : "Inquiry marked as closed."
      );
      window.dispatchEvent(new Event("unistay:refresh-counts"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  const visible =
    filter === "all"
      ? inquiries
      : inquiries.filter((inq) => inq.status === filter);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Host workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold text-ink">Student inbox</h1>
          <p className="mt-1 text-sm text-muted">
            Review booking inquiries from students and reply directly.
          </p>
        </div>

        <Link to="/host/listings" className="ui-btn-outline">
          Back to my listings
        </Link>
      </header>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setFilter(opt.value)}
            className={filter === opt.value ? "ui-chip-active" : "ui-chip"}
          >
            {opt.label}
          </button>
        ))}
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

      {loading ? (
        <p className="text-sm text-muted">Loading inquiries</p>
      ) : visible.length === 0 ? (
        <div className="ui-card p-6 text-sm text-muted">
          No {filter === "all" ? "" : `${filter} `}inquiries yet.
        </div>
      ) : (
        <div className="ui-card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5">Student &amp; Listing</th>
                <th className="px-5 py-3.5">Message</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Reply</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 align-top">
              {visible.map((inq) => {
                const isBusy = busyId === inq._id;
                const draftValue = drafts[inq._id] ?? inq.hostReply ?? "";

                return (
                  <tr key={inq._id} className="hover:bg-surface/50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">
                        {inq.student?.name || "Student"}
                      </p>
                      <p className="text-xs text-muted">{inq.student?.email || ""}</p>
                      <p className="mt-2 font-semibold text-brand">
                        {inq.property?.title || "Listing"}
                      </p>
                      {typeof inq.property?.rent === "number" && (
                        <p className="text-xs text-muted">{formatRent(inq.property.rent)}</p>
                      )}
                      {inq.moveInDate && (
                        <p className="mt-1 text-xs text-muted">Move-in: {inq.moveInDate}</p>
                      )}
                    </td>
                    <td className="max-w-xs px-5 py-4">
                      <p className="whitespace-pre-line text-ink">{inq.message}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(
                          inq.status
                        )}`}
                      >
                        {inq.status}
                      </span>
                    </td>
                    <td className="min-w-[260px] px-5 py-4">
                      <label htmlFor={`reply-${inq._id}`} className="sr-only">
                        Reply to {inq.student?.name || "student"}
                      </label>
                      <textarea
                        id={`reply-${inq._id}`}
                        rows={2}
                        maxLength={1000}
                        value={draftValue}
                        onChange={(e) => setDraft(inq._id, e.target.value)}
                        placeholder="Write reply..."
                        className="ui-input mt-0"
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReply(inq, "responded")}
                          className="ui-btn-primary px-3 py-1.5 text-xs"
                        >
                          {isBusy ? "Sending" : "Send reply"}
                        </button>
                        {inq.status !== "closed" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReply(inq, "closed")}
                            className="ui-btn-outline px-3 py-1.5 text-xs"
                          >
                            Close
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
