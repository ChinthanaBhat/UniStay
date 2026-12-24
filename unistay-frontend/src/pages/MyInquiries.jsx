import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import { formatRent } from "../utils/format";

function statusClass(status) {
  if (status === "responded") {
    return "border-verified-dark/40 bg-verified/5 text-verified-dark";
  }
  if (status === "closed") {
    return "border-ink/25 bg-surface-tint text-ink/80";
  }
  return "border-brand/25 bg-surface text-brand";
}

export default function MyInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    function fetchMine() {
      api
        .get("/inquiries/mine")
        .then((res) => {
          if (cancelled) return;
          const list = res.data.inquiries || [];
          setInquiries(list);
          const hasUnread = list.some((i) => {
            if (i.status !== "responded" && i.status !== "closed") return false;
            if (!i.studentSeenAt) return true;
            const replyTime = new Date(i.respondedAt || i.updatedAt).getTime();
            return replyTime > new Date(i.studentSeenAt).getTime();
          });
          if (hasUnread) {
            api
              .patch("/inquiries/mine/seen")
              .then(() => {
                if (!cancelled) {
                  window.dispatchEvent(new Event("unistay:refresh-counts"));
                }
              })
              .catch(() => null);
          }
        })
        .catch((err) => {
          if (!cancelled) setError(errorMessage(err));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    fetchMine();
    const timer = setInterval(() => {
      if (!document.hidden) fetchMine();
    }, 15000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Booking requests
          </p>
          <h1 className="mt-1 text-3xl font-bold text-ink">My inquiries</h1>
          <p className="mt-1 text-sm text-ink/75">
            Track messages you have sent to hosts and view their replies.
          </p>
        </div>

        <Link to="/listings" className="ui-btn-outline">
          Browse listings
        </Link>
      </header>

      {error && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3.5 text-sm text-red-900">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-ink/75">Loading inquiries</p>
      ) : inquiries.length === 0 ? (
        <div className="ui-card p-6 text-sm text-ink/80">
          <p>You have not sent any inquiries yet.</p>
          <p className="mt-3">
            <Link to="/listings" className="ui-btn-brand">
              Find a listing to inquire about
            </Link>
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {inquiries.map((inq) => (
            <li key={inq._id} className="ui-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  {inq.property ? (
                    <h2 className="text-lg font-bold text-ink">
                      {inq.property.status === "active" ? (
                        <Link
                          to={`/listings/${inq.property._id}`}
                          className="text-brand hover:underline"
                        >
                          {inq.property.title}
                        </Link>
                      ) : (
                        inq.property.title
                      )}
                    </h2>
                  ) : (
                    <h2 className="text-lg font-bold text-ink">Listing unavailable</h2>
                  )}
                  {inq.property?.address && (
                    <p className="text-sm text-ink/75">{inq.property.address}</p>
                  )}
                  {typeof inq.property?.rent === "number" && (
                    <p className="mt-1 font-heading text-base font-bold text-brand">
                      {formatRent(inq.property.rent)}
                    </p>
                  )}
                </div>

                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(
                    inq.status
                  )}`}
                >
                  {inq.status}
                </span>
              </div>

              {inq.moveInDate && (
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-ink/75">
                  Target move-in: {inq.moveInDate}
                </p>
              )}

              <div className="mt-3 rounded-md border border-ink/10 bg-surface p-3.5 text-sm text-ink">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">
                  Your message
                </p>
                <p className="mt-1 whitespace-pre-line">{inq.message}</p>
              </div>

              {inq.hostReply && (
                <div className="mt-3 rounded-md border border-verified-dark/30 bg-verified/5 p-3.5 text-sm text-ink">
                  <p className="text-xs font-semibold uppercase tracking-wide text-verified-dark">
                    Host reply
                  </p>
                  <p className="mt-1 whitespace-pre-line">{inq.hostReply}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

