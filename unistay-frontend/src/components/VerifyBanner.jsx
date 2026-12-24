import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";

// Shown to students whose institutional email is not confirmed yet.
export default function VerifyBanner() {
  const { user } = useAuth();
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const [devPath, setDevPath] = useState("");

  if (!user || user.role !== "student" || user.isVerified !== false) return null;

  async function resend() {
    setSending(true);
    try {
      const res = await api.post("/auth/resend-verification");
      setDevPath(res.data.devVerifyPath || "");
      toast?.showToast(res.data.message || "Verification email sent.", "success");
    } catch (err) {
      toast?.showToast(errorMessage(err), "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div role="status" className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 sm:px-2">
        <span>
          Verify your college email to post reviews and use the roommate finder. Check your inbox for the link.
        </span>
        <button type="button" onClick={resend} disabled={sending} className="font-semibold underline disabled:opacity-60">
          {sending ? "Sending" : "Resend email"}
        </button>
        {devPath && (
          <Link to={devPath} className="font-semibold underline">
            Open dev verification link
          </Link>
        )}
      </div>
    </div>
  );
}