import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";

export default function Home() {
  const { user } = useAuth();

  return (
    <section>
      <h1 className="text-3xl font-bold text-brand">UniStay</h1>
      <p className="mt-2 max-w-xl">
        Verified student housing near BIT Bangalore. Search PGs, hostels and flats by rent,
        room type, gender preference and mess facility.
      </p>
      <p className="mt-6">
        <Link
          to="/listings"
          className="inline-block rounded-md bg-accent px-5 py-3 font-semibold text-ink hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
        >
          Browse listings
        </Link>
      </p>
      {user && (
        <p className="mt-6 rounded-card border border-ink/10 bg-white p-4">
          You are logged in as <strong>{user.name}</strong> with the role{" "}
          <strong>{user.role}</strong>.
        </p>
      )}
    </section>
  );
}