import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import useAuth from "../hooks/useAuth";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const { user, updateUser } = useAuth();
  const [status, setStatus] = useState(token ? "working" : "missing");
  const [error, setError] = useState("");
  const startedRef = useRef(false);

  useEffect(() => {
    if (!token || startedRef.current) return;
    startedRef.current = true; // the link works once, so never call it twice

    api
      .post("/auth/verify-email", { token })
      .then(async () => {
        setStatus("done");
        try {
          const me = await api.get("/auth/me");
          updateUser(me.data.user);
        } catch {
          // not logged in on this browser, which is fine
        }
      })
      .catch((err) => {
        setError(errorMessage(err));
        setStatus("error");
      });
  }, [token, updateUser]);

  return (
    <section className="mx-auto max-w-md py-4">
      <div className="ui-card p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Email verification</p>

        {status === "working" && <h1 className="mt-1 text-2xl font-bold text-ink">Verifying your email</h1>}

        {status === "done" && (
          <>
            <h1 className="mt-1 text-2xl font-bold text-ink">Email verified</h1>
            <p className="mt-2 text-sm text-ink/75">
              Your account is active. Sign in to browse, inquire and use everything on UniStay.
            </p>
            <Link to={user ? "/listings" : "/login"} className="ui-btn-brand mt-6 w-full text-center">
              {user ? "Browse stays" : "Log in"}
            </Link>
          </>
        )}

        {(status === "error" || status === "missing") && (
          <>
            <h1 className="mt-1 text-2xl font-bold text-ink">Link not valid</h1>
            <p role="alert" className="mt-3 rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
              {status === "missing" ? "This link is missing its token." : error}
            </p>
            <p className="mt-3 text-sm text-ink/75">
              Try logging in with your email and password and we will send you a new link.
            </p>
            <Link to="/login" className="ui-btn-brand mt-4 w-full text-center">
              Log in
            </Link>
          </>
        )}
      </div>
    </section>
  );
}