import { useState } from "react";
import api, { errorMessage } from "../api/client";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";
import { CheckIcon } from "../components/Icons";
import PasswordInput from "../components/PasswordInput";

function NotificationsSection({ enabled, onSaved }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function handleToggle(e) {
    setSaving(true);
    try {
      const res = await api.patch("/auth/notifications", { emailNotifications: e.target.checked });
      onSaved(res.data.user);
      toast?.showToast(res.data.user.emailNotifications ? "Email notifications on" : "Email notifications off", "success");
    } catch (err) {
      toast?.showToast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ui-card space-y-2 p-6">
      <h2 className="text-lg font-bold text-ink">Email notifications</h2>
      <label className="flex items-center gap-2.5 text-sm text-ink">
        <input type="checkbox" checked={enabled} disabled={saving} onChange={handleToggle} />
        <span>Email me about replies, visit confirmations and roommate requests</span>
      </label>
    </div>
  );
}

function PreferencesSection({ prefs, onSave }) {
  const [prefForm, setPrefForm] = useState({
    budgetMin: String(prefs.budgetMin || ""),
    budgetMax: String(prefs.budgetMax || ""),
    roomType: prefs.roomType || "single",
    genderPreference: prefs.genderPreference || "any",
    messRequired: Boolean(prefs.messRequired),
    lifestyle: (prefs.lifestyle || []).join(", "),
  });
  const [prefSaving, setPrefSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setPrefSaving(true);
    try {
      await onSave(prefForm);
    } finally {
      setPrefSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="ui-card space-y-4 p-6">
      <div>
        <h2 className="text-lg font-bold text-ink">Housing preferences</h2>
        <p className="mt-0.5 text-xs text-muted">
          Used for rule-based, explainable match scoring on listings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pref-min" className="text-sm font-semibold text-ink">
            Minimum budget (Rs.)
          </label>
          <input
            id="pref-min"
            type="number"
            min="0"
            value={prefForm.budgetMin}
            onChange={(e) => setPrefForm((f) => ({ ...f, budgetMin: e.target.value }))}
            className="ui-input"
          />
        </div>
        <div>
          <label htmlFor="pref-max" className="text-sm font-semibold text-ink">
            Maximum budget (Rs.)
          </label>
          <input
            id="pref-max"
            type="number"
            min="0"
            value={prefForm.budgetMax}
            onChange={(e) => setPrefForm((f) => ({ ...f, budgetMax: e.target.value }))}
            className="ui-input"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pref-room" className="text-sm font-semibold text-ink">
            Preferred room type
          </label>
          <select
            id="pref-room"
            value={prefForm.roomType}
            onChange={(e) => setPrefForm((f) => ({ ...f, roomType: e.target.value }))}
            className="ui-input"
          >
            <option value="single">Single room</option>
            <option value="shared">Shared room</option>
            <option value="flat">Flat</option>
          </select>
        </div>
        <div>
          <label htmlFor="pref-gender" className="text-sm font-semibold text-ink">
            Gender preference
          </label>
          <select
            id="pref-gender"
            value={prefForm.genderPreference}
            onChange={(e) =>
              setPrefForm((f) => ({ ...f, genderPreference: e.target.value }))
            }
            className="ui-input"
          >
            <option value="any">Open to all</option>
            <option value="male">Boys only</option>
            <option value="female">Girls only</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2.5 rounded-btn border border-ink/10 bg-surface px-3.5 py-2.5">
        <input
          id="pref-mess"
          type="checkbox"
          checked={prefForm.messRequired}
          onChange={(e) =>
            setPrefForm((f) => ({ ...f, messRequired: e.target.checked }))
          }
        />
        <label htmlFor="pref-mess" className="text-sm font-semibold text-ink">
          Mess required
        </label>
      </div>

      <div>
        <label htmlFor="pref-lifestyle" className="text-sm font-semibold text-ink">
          Lifestyle tags (comma-separated)
        </label>
        <input
          id="pref-lifestyle"
          type="text"
          value={prefForm.lifestyle}
          onChange={(e) => setPrefForm((f) => ({ ...f, lifestyle: e.target.value }))}
          placeholder="early-riser, quiet-study"
          className="ui-input"
        />
      </div>

      <button type="submit" disabled={prefSaving} className="ui-btn-primary">
        {prefSaving ? "Saving" : "Save preferences"}
      </button>
    </form>
  );
}

export default function Account() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const prefs = user?.preferences || {};

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [pwSaving, setPwSaving] = useState(false);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function savePreferences(prefForm) {
    setError("");
    setNotice("");
    try {
      const res = await api.patch("/auth/preferences", {
        budgetMin: Number(prefForm.budgetMin) || 0,
        budgetMax: Number(prefForm.budgetMax) || 0,
        roomType: prefForm.roomType,
        genderPreference: prefForm.genderPreference,
        messRequired: prefForm.messRequired,
        lifestyle: prefForm.lifestyle
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      updateUser(res.data.user);
      setNotice("Housing preferences saved. Match scores on listings now reflect these preferences.");
      toast?.showToast("Housing preferences saved.", "success");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPwSaving(true);
    setError("");
    setNotice("");
    try {
      await api.patch("/auth/password", pwForm);
      setPwForm({ currentPassword: "", newPassword: "" });
      setNotice("Password updated.");
      toast?.showToast("Password updated.", "success");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="ui-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              Account
            </p>
            <h1 className="mt-1 text-2xl font-bold text-ink">{user?.name}</h1>
            <p className="text-sm text-muted">
              {user?.email} · Role: <span className="font-semibold capitalize text-ink">{user?.role}</span>
            </p>
          </div>
          {user?.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-verified">
              <CheckIcon className="h-3.5 w-3.5" />
              <span>Verified</span>
            </span>
          )}
        </div>
      </header>

      <div aria-live="polite">
        {notice && (
          <p className="ui-card border-brand/25 bg-brand-soft/40 p-3.5 text-sm text-ink">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>

      {user?.role === "student" && (
        <PreferencesSection
          key={JSON.stringify(prefs)}
          prefs={prefs}
          onSave={savePreferences}
        />
      )}

      <NotificationsSection enabled={user?.emailNotifications !== false} onSaved={updateUser} />

      <form onSubmit={handlePasswordSubmit} className="ui-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-ink">Change password</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="curr-pw" className="text-sm font-semibold text-ink">
              Current password
            </label>
            <PasswordInput
              id="curr-pw"
              required
              autoComplete="current-password"
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm((f) => ({ ...f, currentPassword: e.target.value }))
              }
            />
          </div>
          <div>
            <label htmlFor="new-pw" className="text-sm font-semibold text-ink">
              New password
            </label>
            <PasswordInput
              id="new-pw"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
            />
          </div>
        </div>

        <button type="submit" disabled={pwSaving} className="ui-btn-outline">
          {pwSaving ? "Updating" : "Update password"}
        </button>
      </form>
    </section>
  );
}