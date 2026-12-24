import { Link } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import ListingCardSkeleton from "../components/ListingCardSkeleton";
import useWishlist from "../hooks/useWishlist";

export default function Wishlist() {
  const { properties, loading, error } = useWishlist();

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Saved stays
          </p>
          <h1 className="mt-1 text-3xl font-bold text-ink">My wishlist</h1>
          <p className="mt-1 text-sm text-ink/75">
            Compare shortlisted properties before sending a booking inquiry.
          </p>
        </div>

        <Link to="/listings" className="ui-btn-outline">
          Browse listings
        </Link>
      </header>

      {error && (
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3.5 text-sm text-red-900">
          {error}
        </p>
      )}

      {loading ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading saved listings">
          {[1, 2, 3].map((idx) => (
            <li key={idx}>
              <ListingCardSkeleton />
            </li>
          ))}
        </ul>
      ) : properties.length === 0 ? (
        <div className="ui-card p-6 text-sm text-ink/80">
          <p>You have not saved any listings yet.</p>
          <p className="mt-3">
            <Link to="/listings" className="ui-btn-brand">
              Find listings near campus
            </Link>
          </p>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <li key={p._id}>
              <ListingCard listing={p} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

