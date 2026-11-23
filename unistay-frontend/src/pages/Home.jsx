import useAuth from "../hooks/useAuth";

export default function Home() {
  const { user } = useAuth();

  return (
    <section>
      <h1 className="text-3xl font-bold text-brand">UniStay</h1>
      <p className="mt-2 max-w-xl">
        Verified student housing near BIT Bangalore. Listings, filters and maps are coming
        in the next steps.
      </p>
      {user && (
        <p className="mt-4 rounded-card border border-ink/10 bg-white p-4">
          You are logged in as <strong>{user.name}</strong> with the role{" "}
          <strong>{user.role}</strong>.
        </p>
      )}
    </section>
  );
}