import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { errorMessage } from "../api/client";

const inputClass =
  "mt-1 w-full rounded-md border border-ink/40 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    contactPhone: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
      await register(payload);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-brand">Create an account</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-card border border-ink/10 bg-white p-6">
        {error && (
          <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-red-900">
            {error}
          </p>
        )}

        <fieldset>
          <legend className="font-semibold">I am a</legend>
          <div className="mt-2 flex gap-6">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="role"
                value="student"
                checked={form.role === "student"}
                onChange={handleChange}
              />
              Student
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="role"
                value="host"
                checked={form.role === "host"}
                onChange={handleChange}
              />
              Host (PG or flat owner)
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="name" className="font-semibold">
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
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="email" className="font-semibold">
            {form.role === "student" ? "College email address" : "Email address"}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={handleChange}
            className={inputClass}
          />
          {form.role === "student" && (
            <p className="mt-1 text-sm">Students must use their institutional email.</p>
          )}
        </div>

        {form.role === "host" && (
          <div>
            <label htmlFor="contactPhone" className="font-semibold">
              Contact phone number
            </label>
            <input
              id="contactPhone"
              name="contactPhone"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              value={form.contactPhone}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        )}

        <div>
          <label htmlFor="password" className="font-semibold">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={form.password}
            onChange={handleChange}
            className={inputClass}
          />
          <p className="mt-1 text-sm">At least 8 characters.</p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand/90 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 disabled:opacity-60"
        >
          {submitting ? "Creating account" : "Create account"}
        </button>
      </form>

      <p className="mt-4">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand underline">
          Log in
        </Link>
      </p>
    </section>
  );
}