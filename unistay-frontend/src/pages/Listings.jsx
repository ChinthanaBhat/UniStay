import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import ListingCard from "../components/ListingCard";

const inputClass =
  "mt-1 w-full rounded-md border border-ink/40 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand";

const FILTER_KEYS = ["q", "minRent", "maxRent", "roomType", "genderPreference", "messAvailable", "sort"];

export default function Listings() {
  // Filters live in the URL, so the back button and shared links keep working.
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(() =>
    Object.fromEntries(FILTER_KEYS.map((k) => [k, searchParams.get(k) || ""]))
  );
  const [result, setResult] = useState({ properties: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const page = Number(searchParams.get("page")) || 1;
  const query = searchParams.toString();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get("/listings", { params: Object.fromEntries(new URLSearchParams(query)) })
      .then((res) => {
        if (!cancelled) setResult(res.data);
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
  }, [query]);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const next = {};
    FILTER_KEYS.forEach((k) => {
      if (form[k]) next[k] = form[k];
    });
    setSearchParams(next); // resets to page 1
  }

  function handleClear() {
    setForm(Object.fromEntries(FILTER_KEYS.map((k) => [k, ""])));
    setSearchParams({});
  }

  function goToPage(n) {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(n));
    setSearchParams(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <section>
      <h1 className="text-2xl font-bold text-brand">Find a place to stay</h1>

      <form
        onSubmit={handleSubmit}
        aria-label="Filter listings"
        className="mt-6 grid gap-4 rounded-card border border-ink/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2">
          <label htmlFor="q" className="font-semibold">
            Search by name or area
          </label>
          <input id="q" name="q" type="search" value={form.q} onChange={handleChange} className={inputClass} />
        </div>

        <div>
          <label htmlFor="minRent" className="font-semibold">
            Minimum rent (Rs.)
          </label>
          <input id="minRent" name="minRent" type="number" min="0" value={form.minRent} onChange={handleChange} className={inputClass} />
        </div>

        <div>
          <label htmlFor="maxRent" className="font-semibold">
            Maximum rent (Rs.)
          </label>
          <input id="maxRent" name="maxRent" type="number" min="0" value={form.maxRent} onChange={handleChange} className={inputClass} />
        </div>

        <div>
          <label htmlFor="roomType" className="font-semibold">
            Room type
          </label>
          <select id="roomType" name="roomType" value={form.roomType} onChange={handleChange} className={inputClass}>
            <option value="">Any</option>
            <option value="single">Single room</option>
            <option value="shared">Shared room</option>
            <option value="flat">Flat</option>
          </select>
        </div>

        <div>
          <label htmlFor="genderPreference" className="font-semibold">
            Gender preference
          </label>
          <select id="genderPreference" name="genderPreference" value={form.genderPreference} onChange={handleChange} className={inputClass}>
            <option value="">Any</option>
            <option value="male">Boys only</option>
            <option value="female">Girls only</option>
            <option value="any">Open to all</option>
          </select>
        </div>

        <div>
          <label htmlFor="messAvailable" className="font-semibold">
            Mess
          </label>
          <select id="messAvailable" name="messAvailable" value={form.messAvailable} onChange={handleChange} className={inputClass}>
            <option value="">Any</option>
            <option value="true">Mess available</option>
            <option value="false">No mess</option>
          </select>
        </div>

        <div>
          <label htmlFor="sort" className="font-semibold">
            Sort by
          </label>
          <select id="sort" name="sort" value={form.sort} onChange={handleChange} className={inputClass}>
            <option value="">Newest first</option>
            <option value="rent_asc">Rent, low to high</option>
            <option value="rent_desc">Rent, high to low</option>
          </select>
        </div>

        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            className="rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand/90 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
          >
            Apply filters
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-md border border-brand px-4 py-2 font-semibold text-brand hover:bg-brand hover:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
          >
            Clear filters
          </button>
        </div>
      </form>

      <div className="mt-6" aria-live="polite">
        {loading && <p>Loading listings</p>}
        {error && (
          <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-red-900">
            {error}
          </p>
        )}
        {!loading && !error && (
          <p>
            {result.total === 0
              ? "No listings match these filters."
              : `${result.total} listing${result.total === 1 ? "" : "s"} found`}
          </p>
        )}
      </div>

      {!loading && !error && result.properties.length > 0 && (
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.properties.map((p) => (
            <li key={p._id}>
              <ListingCard listing={p} />
            </li>
          ))}
        </ul>
      )}

      {result.pages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
            className="rounded-md border border-brand px-4 py-2 font-semibold text-brand focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
          >
            Previous page
          </button>
          <span>
            Page {page} of {result.pages}
          </span>
          <button
            type="button"
            disabled={page >= result.pages}
            onClick={() => goToPage(page + 1)}
            className="rounded-md border border-brand px-4 py-2 font-semibold text-brand focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
          >
            Next page
          </button>
        </nav>
      )}
    </section>
  );
}