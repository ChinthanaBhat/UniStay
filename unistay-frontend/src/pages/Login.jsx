import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { errorMessage } from "../api/client";
import PasswordInput from "../components/PasswordInput";

function canAccessPath(role, path) {
  if (!path) return false;
  if (path.startsWith("/admin")) return role === "admin";
  if (path.startsWith("/host")) return role === "host";
  if (path.startsWith("/listings")) return role === "student" || role === "admin";
  return true;
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const roleHint = location.state?.roleHint;

  const [form, setForm] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedIn = await login(form.email, form.password, remember);
      const fallback =
        loggedIn.role === "admin"
          ? "/admin"
          : loggedIn.role === "host"
            ? "/host/listings"
            : "/listings";
      navigate(canAccessPath(loggedIn.role, from) ? from : fallback);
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
          Welcome back
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Log in to UniStay</h1>
        <p className="mt-1 text-sm text-ink/75">
          Sign in with your student, host, or admin account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {roleHint && (
            <p className="rounded-md border border-brand/25 bg-brand/5 p-3 text-sm text-ink">
              Sign in with a <strong>{roleHint}</strong> account to open that section.
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="email" className="text-sm font-semibold text-ink">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={handleChange}
              className="ui-input"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="password" className="text-sm font-semibold text-ink">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-brand underline hover:text-brand-dark"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={handleChange}
            />
          </div>

          <label htmlFor="remember" className="flex items-start gap-2.5 text-sm text-ink">
            <input
              id="remember"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Keep me signed in for 7 days
              <span className="block text-xs text-muted">Only on your own device. If unticked, you are logged out when you close the browser.</span>
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn-brand mt-2 w-full py-2.5"
          >
            {submitting ? "Logging in" : "Log in"}
          </button>
        </form>

        <p className="mt-6 border-t border-ink/10 pt-4 text-sm text-ink/80">
          New to UniStay?{" "}
          <Link to="/register" className="font-semibold text-brand underline">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}