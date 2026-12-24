import { Link } from "react-router-dom";

export default function Terms() {
  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
          Legal
        </p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Terms of use</h1>
        <p className="mt-1 text-sm text-ink/75">
          Guidelines for students, hosts, and administrators using UniStay.
        </p>
      </header>

      <div className="ui-card space-y-4 p-6 text-sm leading-relaxed text-ink/85">
        <p>
          <strong>Platform scope:</strong> UniStay is a student housing discovery and inquiry
          platform developed as a final-year MCA project (MPRJ384) at BIT Bangalore. UniStay
          does not process rent payments or execute rental agreements.
        </p>
        <p>
          <strong>Listing accuracy &amp; distances:</strong> Hosts are responsible for providing
          accurate rent, room type, availability, and location coordinates. Map distances shown
          on UniStay are straight-line estimates, not road travel distances.
        </p>
        <p>
          <strong>Moderation &amp; reviews:</strong> All new and edited property listings
          require admin approval before appearing to students. Verified student accounts may
          post one honest review per active listing. Administrators may reject listings or
          deactivate accounts that violate platform rules.
        </p>
      </div>

      <p>
        <Link to="/" className="text-sm font-semibold text-brand-dark underline">
          Back to Home
        </Link>
      </p>
    </section>
  );
}

