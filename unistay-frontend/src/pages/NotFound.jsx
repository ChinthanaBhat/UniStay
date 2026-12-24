import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-lg py-10">
      <div className="ui-card p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
          404
        </p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-ink/75">
          The page you requested does not exist or has been moved.
        </p>
        <p className="mt-6">
          <Link to="/" className="ui-btn-brand">
            Return to Home
          </Link>
        </p>
      </div>
    </section>
  );
}

