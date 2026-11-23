import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import { GENDER_LABELS, ROOM_TYPES, formatRent, imageUrl } from "../utils/format";

export default function ListingDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setActivePhoto(0);

    api
      .get(`/listings/${id}`)
      .then((res) => {
        if (!cancelled) setListing(res.data.property);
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
  }, [id]);

  if (loading) return <p>Loading listing</p>;

  if (error || !listing) {
    return (
      <section>
        <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-red-900">
          {error || "Listing not found"}
        </p>
        <p className="mt-4">
          <Link to="/listings" className="font-semibold text-brand underline">
            Back to all listings
          </Link>
        </p>
      </section>
    );
  }

  const images = listing.images || [];
  const verified = listing.host?.verificationStatus === "verified";
  const { from, to } = listing.semesterAvailability || {};

  return (
    <article>
      <p>
        <Link to="/listings" className="font-semibold text-brand underline">
          Back to all listings
        </Link>
      </p>

      <h1 className="mt-4 text-3xl font-bold text-brand">{listing.title}</h1>
      <p className="mt-1">{listing.address}</p>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {images.length > 0 ? (
            <>
              <img
                src={imageUrl(images[activePhoto].url, 1000)}
                alt={`Photo ${activePhoto + 1} of ${images.length}: ${listing.title}`}
                className="h-80 w-full rounded-card object-cover"
              />
              {images.length > 1 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Choose a photo">
                  {images.map((img, i) => (
                    <li key={img.publicId}>
                      <button
                        type="button"
                        onClick={() => setActivePhoto(i)}
                        aria-label={`Show photo ${i + 1}`}
                        aria-pressed={i === activePhoto}
                        className={`overflow-hidden rounded-md border-2 focus:outline-none focus:ring-2 focus:ring-brand ${
                          i === activePhoto ? "border-brand" : "border-transparent"
                        }`}
                      >
                        <img src={imageUrl(img.url, 160)} alt="" className="h-16 w-24 object-cover" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="flex h-80 items-center justify-center rounded-card bg-white">
              No photos yet
            </div>
          )}

          <h2 className="mt-8 text-xl font-bold">About this place</h2>
          <p className="mt-2 whitespace-pre-line">{listing.description}</p>

          {listing.amenities?.length > 0 && (
            <>
              <h2 className="mt-8 text-xl font-bold">Amenities</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {listing.amenities.map((a) => (
                  <li key={a} className="rounded-md border border-ink/20 bg-white px-3 py-1">
                    {a}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside className="h-fit rounded-card border border-ink/10 bg-white p-6">
          <p className="text-2xl font-bold">{formatRent(listing.rent)}</p>

          <dl className="mt-4 space-y-2">
            <div className="flex justify-between gap-4">
              <dt>Room type</dt>
              <dd className="font-semibold">{ROOM_TYPES[listing.roomType]}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Occupancy</dt>
              <dd className="font-semibold">{listing.occupancy}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Suitable for</dt>
              <dd className="font-semibold">{GENDER_LABELS[listing.genderPreference]}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Mess</dt>
              <dd className="font-semibold">{listing.messAvailable ? "Available" : "Not available"}</dd>
            </div>
            {(from || to) && (
              <div className="flex justify-between gap-4">
                <dt>Available</dt>
                <dd className="font-semibold">
                  {from || "?"} to {to || "?"}
                </dd>
              </div>
            )}
          </dl>

          <p
            className={`mt-6 rounded-md border px-3 py-2 font-semibold ${
              verified ? "border-verified-dark text-verified-dark" : "border-ink/30"
            }`}
          >
            {verified ? "Verified host" : "Host not verified yet"}
          </p>
        </aside>
      </div>
    </article>
  );
}