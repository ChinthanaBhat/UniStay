import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";

function toLocalInput(date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
}

// Student proposes up to 3 times; the host confirms one.
export default function VisitRequestForm({ listingId, user }) {
  const [minValue] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [slots, setSlots] = useState(["", "", ""]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (user?.isVerified === false) {
    return (
      <div className="mt-6 border-t border-ink/10 pt-5 text-sm text-muted">
        Verify your college email to request a visit.
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const chosen = slots.filter(Boolean).map((s) => new Date(s).toISOString());
    if (chosen.length === 0) {
      setError("Pick at least one time.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/visits", { propertyId: listingId, slots: chosen, note: note.trim() });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="mt-6 rounded-btn border border-green-200 bg-green-50 p-3.5 text-sm text-green-900" role="status">
        Visit request sent. The host will confirm one of your times.{" "}
        <Link to="/visits" className="font-semibold underline">
          Track it here
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-3 border-t border-ink/10 pt-5">
      <h2 className="text-base font-bold text-ink">Request a visit</h2>
      <p className="text-xs text-muted">Suggest up to 3 times. The host picks one that works.</p>
      {error && (
        <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
          {error}
        </p>
      )}
      {slots.map((value, i) => (
        <div key={i}>
          <label htmlFor={`visit-slot-${i}`} className="text-xs font-semibold text-ink">
            Option {i + 1}{i === 0 ? "" : " (optional)"}
          </label>
          <input
            id={`visit-slot-${i}`}
            type="datetime-local"
            min={minValue}
            value={value}
            onChange={(e) => setSlots((prev) => prev.map((s, idx) => (idx === i ? e.target.value : s)))}
            className="ui-input"
          />
        </div>
      ))}
      <div>
        <label htmlFor="visit-note" className="text-xs font-semibold text-ink">
          Note (optional)
        </label>
        <textarea id="visit-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="ui-input" />
      </div>
      <button type="submit" disabled={submitting} className="ui-btn-brand w-full">
        {submitting ? "Sending" : "Send visit request"}
      </button>
    </form>
  );
}