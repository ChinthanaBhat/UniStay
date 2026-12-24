import { useState } from "react";

const money = (n) => `Rs. ${Math.round(n).toLocaleString("en-IN")}`;

// Real monthly cost = rent + mess + the student's own travel estimate. Only uses numbers the host listed or the student types in.
export default function BudgetCalculator({ listing }) {
  const rent = Number(listing.rent) || 0;
  const deposit = Number(listing.deposit) || 0;
  const messCharge = Number(listing.messCharge) || 0;

  const [months, setMonths] = useState("6");
  const [useMess, setUseMess] = useState(false);
  const [travelPerDay, setTravelPerDay] = useState("");
  const [daysPerMonth, setDaysPerMonth] = useState("22");

  const monthCount = Math.max(1, Math.min(12, Number(months) || 1));
  const mess = useMess ? messCharge : 0;
  const travel = (Number(travelPerDay) || 0) * (Number(daysPerMonth) || 0);
  const monthly = rent + mess + travel;

  return (
    <section className="ui-card p-6" aria-label="Budget calculator">
      <h2 className="text-xl font-bold text-ink">What will it really cost?</h2>
      <p className="mt-1 text-sm text-muted">
        Rent alone is not the full picture. Add food and travel to see your monthly cost.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="bc-months" className="text-xs font-semibold uppercase tracking-wide text-muted">
            Months staying
          </label>
          <input id="bc-months" type="number" min="1" max="12" value={months} onChange={(e) => setMonths(e.target.value)} className="ui-input" />
        </div>
        <div>
          <label htmlFor="bc-travel" className="text-xs font-semibold uppercase tracking-wide text-muted">
            Travel to campus per day (Rs.)
          </label>
          <input id="bc-travel" type="number" min="0" placeholder="0" value={travelPerDay} onChange={(e) => setTravelPerDay(e.target.value)} className="ui-input" />
        </div>
        <div>
          <label htmlFor="bc-days" className="text-xs font-semibold uppercase tracking-wide text-muted">
            Campus days per month
          </label>
          <input id="bc-days" type="number" min="0" max="31" value={daysPerMonth} onChange={(e) => setDaysPerMonth(e.target.value)} className="ui-input" />
        </div>
      </div>

      {listing.messAvailable &&
        (messCharge > 0 ? (
          <label className="mt-4 flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={useMess} onChange={(e) => setUseMess(e.target.checked)} />
            <span>Include the mess ({money(messCharge)} per month)</span>
          </label>
        ) : (
          <p className="mt-4 text-sm text-muted">The host has not listed a mess charge. Ask in your inquiry.</p>
        ))}

      <dl className="mt-5 divide-y divide-ink/10 rounded-btn border border-ink/10 text-sm">
        <div className="flex justify-between gap-4 px-4 py-2.5">
          <dt className="text-muted">Rent</dt>
          <dd className="font-semibold text-ink">{money(rent)}</dd>
        </div>
        {useMess && (
          <div className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted">Mess</dt>
            <dd className="font-semibold text-ink">{money(mess)}</dd>
          </div>
        )}
        {travel > 0 && (
          <div className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted">Travel</dt>
            <dd className="font-semibold text-ink">{money(travel)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 bg-brand-soft/50 px-4 py-3">
          <dt className="font-semibold text-ink">Monthly total</dt>
          <dd className="font-bold text-brand-dark">{money(monthly)}</dd>
        </div>
        <div className="flex justify-between gap-4 px-4 py-2.5">
          <dt className="text-muted">For {monthCount} month{monthCount === 1 ? "" : "s"}</dt>
          <dd className="font-semibold text-ink">{money(monthly * monthCount)}</dd>
        </div>
        {deposit > 0 && (
          <div className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted">One-time deposit (refundable terms set by host)</dt>
            <dd className="font-semibold text-ink">{money(deposit)}</dd>
          </div>
        )}
      </dl>
      <p className="mt-2 text-xs text-muted">Estimate only. It uses what the host listed and what you typed in.</p>
    </section>
  );
}