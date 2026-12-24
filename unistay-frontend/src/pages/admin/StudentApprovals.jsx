import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../api/client";

export default function StudentApprovals() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [rejectId, setRejectId] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/admin/student-approvals", { params: { status: "pending" } })
      .then((res) => {
        if (!cancelled) setStudents(res.data.students);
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
  }, []);

  async function decide(student, decision) {
    setBusyId(student._id);
    setError("");
    setNotice("");
    try {
      await api.patch(`/admin/student-approvals/${student._id}`, {
        decision,
        rejectionReason: decision === "rejected" ? reason : "",
      });
      setStudents((list) => list.filter((s) => s._id !== student._id));
      setRejectId("");
      setReason("");
      setNotice(
        decision === "approved"
          ? `${student.name} can now sign in.`
          : `${student.name} was rejected and has been emailed.`
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <Link to="/admin" className="text-sm font-semibold text-brand underline">
          Back to admin dashboard
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-ink">Student approvals</h1>
        <p className="mt-1 text-sm text-ink/75">
          These students registered with a non-college email. Check that the ID card photo matches
          the name, then approve or reject. The photo is deleted when you decide.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900">
          {notice}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted">Loading approvals</p>
      ) : students.length === 0 ? (
        <div className="ui-card p-6 text-sm text-muted">No students are waiting for approval.</div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {students.map((s) => {
            const busy = busyId === s._id;
            const rejecting = rejectId === s._id;
            return (
              <li key={s._id} className="ui-card space-y-3 p-5">
                <div>
                  <p className="font-semibold text-ink">{s.name}</p>
                  <p className="text-sm text-muted">{s.email}</p>
                  <p className="text-xs text-muted">
                    Registered {new Date(s.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>

                {s.idImageUrl ? (
                  <a href={s.idImageUrl} target="_blank" rel="noopener noreferrer">
                    <img
                      src={s.idImageUrl}
                      alt={`College ID submitted by ${s.name}`}
                      className="max-h-64 w-full rounded-btn border border-ink/10 object-contain"
                    />
                  </a>
                ) : (
                  <p className="text-sm text-red-700">No ID image on record.</p>
                )}

                {rejecting ? (
                  <div className="space-y-2">
                    <label htmlFor={`reason-${s._id}`} className="text-xs font-semibold text-ink">
                      Reason shown to the student (optional)
                    </label>
                    <input
                      id={`reason-${s._id}`}
                      type="text"
                      maxLength={500}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="For example: ID photo is blurry"
                      className="ui-input"
                    />
                    <div className="flex gap-2">
                      <button type="button" disabled={busy} onClick={() => decide(s, "rejected")} className="ui-btn-danger px-3 py-1.5 text-xs">
                        {busy ? "Saving" : "Confirm reject"}
                      </button>
                      <button type="button" onClick={() => setRejectId("")} className="ui-btn-outline px-3 py-1.5 text-xs">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} onClick={() => decide(s, "approved")} className="ui-btn-primary px-3 py-1.5 text-xs">
                      {busy ? "Saving" : "Approve"}
                    </button>
                    <button type="button" disabled={busy} onClick={() => { setRejectId(s._id); setReason(""); }} className="ui-btn-danger px-3 py-1.5 text-xs">
                      Reject
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}