import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";

const STATUS_STYLE = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-green-200 bg-green-50 text-green-800",
  declined: "border-red-200 bg-red-50 text-red-800",
  cancelled: "border-ink/15 bg-surface text-muted",
};

function when(date) {
  return new Date(date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function StatusBadge({ status }) {
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[status] || STATUS_STYLE.cancelled}`}>
      {status}
    </span>
  );
}

function StudentVisit({ visit, onCancel, busy }) {
  const canCancel = visit.status === "pending" || visit.status === "confirmed";
  return (
    <li className="ui-card space-y-2 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Link to={`/listings/${visit.property?._id}`} className="font-bold text-ink hover:text-brand-dark">
          {visit.property?.title || "Listing removed"}
        </Link>
        <StatusBadge status={visit.status} />
      </div>
      {visit.property?.address && <p className="text-xs text-muted">{visit.property.address}</p>}

      {visit.status === "confirmed" ? (
        <p className="text-sm font-semibold text-green-800">Confirmed for {when(visit.confirmedSlot)}</p>
      ) : (
        <div className="text-sm text-ink/80">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Times you proposed</p>
          <ul className="mt-1 list-disc pl-5">
            {visit.slots.map((s) => (
              <li key={s}>{when(s)}</li>
            ))}
          </ul>
        </div>
      )}
      {visit.hostNote && <p className="text-sm text-ink/80">Host note: {visit.hostNote}</p>}

      {canCancel && (
        <button type="button" disabled={busy} onClick={() => onCancel(visit._id)} className="ui-btn-outline px-3 py-1.5 text-xs">
          Cancel visit
        </button>
      )}
    </li>
  );
}

function HostVisit({ visit, onConfirm, onDecline, busy }) {
  const [slot, setSlot] = useState(visit.slots[0]);
  const [hostNote, setHostNote] = useState("");
  const pending = visit.status === "pending";

  return (
    <li className="ui-card space-y-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-ink">{visit.property?.title || "Listing removed"}</p>
          <p className="text-xs text-muted">
            {visit.student?.name} · {visit.student?.email}
          </p>
        </div>
        <StatusBadge status={visit.status} />
      </div>
      {visit.note && <p className="text-sm text-ink/80">Student note: {visit.note}</p>}

      {visit.status === "confirmed" && (
        <p className="text-sm font-semibold text-green-800">Confirmed for {when(visit.confirmedSlot)}</p>
      )}

      {pending && (
        <>
          <fieldset>
            <legend className="text-xs font-semibold uppercase tracking-wide text-muted">Pick a time</legend>
            <div className="mt-1.5 space-y-1.5">
              {visit.slots.map((s) => (
                <label key={s} className="flex items-center gap-2 text-sm text-ink">
                  <input type="radio" name={`slot-${visit._id}`} checked={slot === s} onChange={() => setSlot(s)} />
                  <span>{when(s)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`note-${visit._id}`} className="text-xs font-semibold text-ink">
              Note to student (optional)
            </label>
            <input id={`note-${visit._id}`} maxLength={300} value={hostNote} onChange={(e) => setHostNote(e.target.value)} className="ui-input" />
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => onConfirm(visit._id, slot, hostNote)} className="ui-btn-brand px-3 py-1.5 text-xs">
              Confirm this time
            </button>
            <button type="button" disabled={busy} onClick={() => onDecline(visit._id, hostNote)} className="ui-btn-danger px-3 py-1.5 text-xs">
              Decline
            </button>
          </div>
        </>
      )}
    </li>
  );
}

export default function Visits() {
  const { user } = useAuth();
  const toast = useToast();
  const isHost = user?.role === "host";
  const endpoint = isHost ? "/visits/host" : "/visits/mine";

  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get(endpoint)
      .then((res) => {
        if (!cancelled) setVisits(res.data.visits);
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
  }, [endpoint]);

  const act = useCallback(
    async (path, body, message) => {
      setBusy(true);
      try {
        const res = await api.patch(path, body);
        setVisits((prev) => prev.map((v) => (v._id === res.data.visit._id ? { ...v, ...res.data.visit, property: v.property, student: v.student } : v)));
        toast?.showToast(message, "success");
      } catch (err) {
        toast?.showToast(errorMessage(err), "error");
      } finally {
        setBusy(false);
      }
    },
    [toast]
  );

  return (
    <section className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Visits</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">{isHost ? "Visit requests" : "My visits"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isHost ? "Students suggest times. Confirm one that works for you." : "Request a visit from any listing page. The host confirms one of your times."}
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {loading && <p className="text-sm text-muted">Loading</p>}
      {!loading && !error && visits.length === 0 && (
        <p className="ui-card p-6 text-sm text-muted">
          {isHost ? "No visit requests yet." : "You have not requested any visits yet."}
          {!isHost && (
            <>
              {" "}
              <Link to="/listings" className="font-semibold text-brand underline">
                Browse stays
              </Link>
            </>
          )}
        </p>
      )}

      <ul className="space-y-4">
        {visits.map((v) =>
          isHost ? (
            <HostVisit
              key={v._id}
              visit={v}
              busy={busy}
              onConfirm={(id, slot, hostNote) => act(`/visits/${id}/confirm`, { slot, hostNote }, "Visit confirmed")}
              onDecline={(id, hostNote) => act(`/visits/${id}/decline`, { hostNote }, "Visit declined")}
            />
          ) : (
            <StudentVisit key={v._id} visit={v} busy={busy} onCancel={(id) => act(`/visits/${id}/cancel`, {}, "Visit cancelled")} />
          )
        )}
      </ul>
    </section>
  );
}