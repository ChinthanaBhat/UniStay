import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { errorMessage } from "../api/client";
import PasswordInput from "../components/PasswordInput";
import { looksLikeCollegeEmail } from "../utils/studentEmail";

const ID_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ID_MAX_SIZE = 5 * 1024 * 1024;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") === "host" ? "host" : "student";
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: initialRole,
    contactPhone: "",
  });
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState(null); // set after a student registers, until they verify
  const [idFile, setIdFile] = useState(null);
  const [awaitingApproval, setAwaitingApproval] = useState(false);
  const needsId =
    form.role === "student" && form.email.includes("@") && !looksLikeCollegeEmail(form.email);

  function handleIdFile(e) {
    const file = e.target.files?.[0] || null;
    if (file && (!ID_TYPES.includes(file.type) || file.size > ID_MAX_SIZE)) {
      setError("The ID photo must be a JPG, PNG or WebP image up to 5 MB.");
      e.target.value = "";
      setIdFile(null);
      return;
    }
    setError("");
    setIdFile(file);
  }

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const payload = {
      name: form.name,
      email: form.email,
      password: form.password,
      role: form.role,
    };
    // The API rejects contactPhone for students, so only hosts send it.
    if (form.role === "host" && form.contactPhone) payload.contactPhone = form.contactPhone;

    try {
      let body = payload;
      if (form.role === "student" && idFile) {
        body = new FormData();
        Object.entries(payload).forEach(([k, v]) => body.append(k, v));
        body.append("studentId", idFile);
      }
      const result = await register(body);
      if (result.pendingApproval) {
        setAwaitingApproval(true);
      } else if (result.verificationRequired) {
        setPending({ sent: result.verificationEmailSent, devPath: result.devVerifyPath, email: result.user.email });
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (awaitingApproval) {
    return (
      <section className="mx-auto max-w-lg py-4">
        <div className="ui-card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">Submitted</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Waiting for admin approval</h1>
          <p className="mt-2 text-sm text-ink/75">
            An admin will check your college ID. You will get an email at {form.email} when it is
            approved, and you can sign in after that. Your ID photo is deleted once it is reviewed.
          </p>
          <Link to="/login" className="ui-btn-brand mt-6 w-full text-center">
            Go to login
          </Link>
        </div>
      </section>
    );
  }

  if (pending) {
    return (
      <section className="mx-auto max-w-lg py-4">
        <div className="ui-card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">One more step</p>
          <h1 className="mt-1 text-2xl font-bold text-ink">Verify your college email</h1>
          <p className="mt-2 text-sm text-ink/75">
            {pending.sent
              ? `We sent a verification link to ${pending.email}. Open it to activate your account, then sign in.`
              : "We could not send the verification email right now. Try logging in in a moment and we will send a new link."}
          </p>
          {pending.devPath && (
            <p className="mt-3 rounded-md border border-ink/15 bg-surface p-3 text-sm text-ink">
              Development mode: email is not configured.{" "}
              <Link to={pending.devPath} className="font-semibold text-brand underline">
                Open the verification link
              </Link>
            </p>
          )}
          <Link to="/login" className="ui-btn-brand mt-6 w-full text-center">
            Go to login
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-lg py-4">
      <div className="ui-card p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">
          Join UniStay
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Create an account</h1>
        <p className="mt-1 text-sm text-ink/75">
          Choose whether you are searching for housing or listing a property.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
              {error}
            </p>
          )}

          <fieldset>
            <legend className="text-sm font-semibold text-ink">Account type</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-sm transition-colors ${
                  form.role === "student"
                    ? "border-brand bg-brand/5 text-ink"
                    : "border-ink/20 bg-white text-ink/80 hover:border-ink/40"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="student"
                  checked={form.role === "student"}
                  onChange={handleChange}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-semibold text-ink">Student</span>
                  <span className="block text-xs text-ink/70">Browse verified stays</span>
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-sm transition-colors ${
                  form.role === "host"
                    ? "border-brand bg-brand/5 text-ink"
                    : "border-ink/20 bg-white text-ink/80 hover:border-ink/40"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="host"
                  checked={form.role === "host"}
                  onChange={handleChange}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-semibold text-ink">Host</span>
                  <span className="block text-xs text-ink/70">List a PG, hostel, or flat</span>
                </span>
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor="name" className="text-sm font-semibold text-ink">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={form.name}
              onChange={handleChange}
              className="ui-input"
            />
          </div>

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
            {form.role === "student" && (
              <p className="mt-1 text-xs text-ink/75">
                Use your college email to activate your account with a link. Any other email needs a
                college ID photo for admin approval.
              </p>
            )}
          </div>

          {form.role === "host" && (
            <div>
              <label htmlFor="contactPhone" className="text-sm font-semibold text-ink">
                Contact phone number
              </label>
              <input
                id="contactPhone"
                name="contactPhone"
                type="tel"
                autoComplete="tel"
                required
                minLength={8}
                maxLength={20}
                value={form.contactPhone}
                onChange={handleChange}
                className="ui-input"
              />
            </div>
          )}

          <div>
            <label htmlFor="password" className="text-sm font-semibold text-ink">
              Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={form.password}
              onChange={handleChange}
            />
            <p className="mt-1 text-xs text-ink/75">At least 8 characters.</p>
          </div>

          {needsId && (
            <div className="rounded-btn border border-ink/15 bg-surface p-3.5">
              <label htmlFor="studentId" className="text-sm font-semibold text-ink">
                College ID card photo
              </label>
              <p className="mt-1 text-xs text-ink/75">
                This is not a college email, so an admin must check your ID before you can sign in.
                Use your college email instead to skip this step. JPG, PNG or WebP, up to 5 MB.
              </p>
              <input
                id="studentId"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={handleIdFile}
                className="mt-2 block w-full text-sm"
              />
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-btn border border-ink/15 bg-surface p-3 text-xs text-ink">
            <input
              id="consent"
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <label htmlFor="consent" className="leading-relaxed">
              I agree to the{" "}
              <Link to="/privacy" className="font-semibold text-brand underline">
                Privacy notice
              </Link>{" "}
              and{" "}
              <Link to="/terms" className="font-semibold text-brand underline">
                Terms of use
              </Link>
              {needsId && ", and I allow UniStay admins to view my ID photo to verify that I am a student"}
              .
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn-brand mt-2 w-full py-2.5"
          >
            {submitting ? "Creating account" : "Create account"}
          </button>
        </form>

        <p className="mt-6 border-t border-ink/10 pt-4 text-sm text-ink/80">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand underline">
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}