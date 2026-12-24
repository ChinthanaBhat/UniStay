import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [devResetPath, setDevResetPath] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setDevResetPath("");
    setSubmitting(true);
    try {
      const res = await api.post("/auth/forgot-password", { email: email.trim() });
      setNotice(res.data.message || "Check your email for reset instructions.");
      if (res.data.devResetPath) {
        setDevResetPath(res.data.devResetPath);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md py-4">
      <div className="ui-card p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">
          Account recovery
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Forgot your password?</h1>
        <p className="mt-1 text-sm text-ink/75">
          Enter your registered email address and we will generate a 15-minute password reset link.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
              {error}
            </p>
          )}
          {notice && (
            <div className="rounded-md border border-brand/25 bg-brand-soft/40 p-3.5 text-sm text-ink">
              <p>{notice}</p>
              {devResetPath && (
                <Link
                  to={devResetPath}
                  className="mt-2 inline-block font-semibold text-brand underline hover:text-brand-dark"
                >
                  Open password reset page
                </Link>
              )}
            </div>
          )}

          <div>
            <label htmlFor="reset-email" className="text-sm font-semibold text-ink">
              Email address
            </label>
            <input
              id="reset-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="ui-input"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn-brand mt-2 w-full py-2.5"
          >
            {submitting ? "Sending link" : "Send reset link"}
          </button>
        </form>

        <p className="mt-6 border-t border-ink/10 pt-4 text-sm text-ink/80">
          Remembered your password?{" "}
          <Link to="/login" className="font-semibold text-brand underline">
            Back to log in
          </Link>
        </p>
      </div>
    </section>
  );
}

