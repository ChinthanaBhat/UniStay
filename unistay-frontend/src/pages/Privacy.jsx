import { Link } from "react-router-dom";

export default function Privacy() {
  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
          Legal
        </p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Privacy notice</h1>
        <p className="mt-1 text-sm text-ink/75">
          How UniStay handles account, listing, and inquiry information.
        </p>
      </header>

      <div className="ui-card space-y-4 p-6 text-sm leading-relaxed text-ink/85">
        <p>
          <strong>Account information:</strong> UniStay stores your name, email address,
          hashed password, role (student, host, or admin), and verification status in MongoDB
          Atlas. Authentication uses an httpOnly session cookie.
        </p>
        <p>
          <strong>Host &amp; listing data:</strong> Host contact phone numbers and uploaded
          property photos (hosted on Cloudinary) are stored to display approved listings and
          enable admin moderation. Government ID numbers are never stored in the database.
        </p>
        <p>
          <strong>Inquiries, reviews &amp; AI assistant:</strong> Booking inquiries and
          verified student reviews are stored so students and hosts can communicate. When you
          use the AI Housing Assistant, your search prompt is sent from the UniStay server to
          the Gemini API to extract housing filters only.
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

