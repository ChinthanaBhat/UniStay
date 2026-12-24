import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import PasswordInput from "../components/PasswordInput";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Reset token is missing. Request a new password reset link.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", { token, newPassword });
      setDone(true);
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
        <h1 className="mt-1 text-2xl font-bold text-ink">Set a new password</h1>
        <p className="mt-1 text-sm text-ink/75">
          Choose a strong password with at least 8 characters.
        </p>

        {!token ? (
          <div className="mt-6 space-y-4">
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
              This reset link is missing a token or is incomplete.
            </p>
            <Link to="/forgot-password" className="ui-btn-brand w-full text-center">
              Request a new reset link
            </Link>
          </div>
        ) : done ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-md border border-green-700/25 bg-green-50 p-3.5 text-sm text-verified">
              Your password has been reset successfully.
            </p>
            <Link to="/login" className="ui-btn-brand w-full text-center">
              Log in with new password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
                {error}
              </p>
            )}

            <div>
              <label htmlFor="reset-new-pw" className="text-sm font-semibold text-ink">
                New password
              </label>
              <PasswordInput
                id="reset-new-pw"
                name="newPassword"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink/75">At least 8 characters.</p>
            </div>

            <div>
              <label htmlFor="reset-confirm-pw" className="text-sm font-semibold text-ink">
                Confirm new password
              </label>
              <PasswordInput
                id="reset-confirm-pw"
                name="confirmPassword"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="ui-btn-brand mt-2 w-full py-2.5"
            >
              {submitting ? "Resetting password" : "Reset password"}
            </button>
          </form>
        )}

        <p className="mt-6 border-t border-ink/10 pt-4 text-sm text-ink/80">
          Need a fresh link?{" "}
          <Link to="/forgot-password" className="font-semibold text-brand underline">
            Request password reset
          </Link>
        </p>
      </div>
    </section>
  );
}

