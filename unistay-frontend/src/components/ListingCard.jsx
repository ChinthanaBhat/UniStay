import { Link } from "react-router-dom";
import { GENDER_LABELS, ROOM_TYPES, formatRent, imageUrl } from "../utils/format";

export default function ListingCard({ listing }) {
  const photo = listing.images?.[0];

  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-ink/10 bg-white">
      {photo ? (
        <img
          src={imageUrl(photo.url, 600)}
          alt={`Photo of ${listing.title}`}
          loading="lazy"
          className="h-44 w-full object-cover"
        />
      ) : (
        <div className="flex h-44 items-center justify-center bg-surface text-sm">
          No photos yet
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-bold">
          <Link
            to={`/listings/${listing._id}`}
            className="text-brand hover:underline focus:outline-none focus:ring-2 focus:ring-brand"
          >
            {listing.title}
          </Link>
        </h2>
        <p className="mt-1 text-sm">{listing.address}</p>
        <p className="mt-3 font-semibold">{formatRent(listing.rent)}</p>
        <p className="mt-1 text-sm">
          {ROOM_TYPES[listing.roomType]}, {GENDER_LABELS[listing.genderPreference]}
          {listing.messAvailable ? ", mess available" : ""}
        </p>
        {typeof listing.distanceKm === "number" && (
          <p className="mt-1 text-sm">{listing.distanceKm} km from campus</p>
        )}
      </div>
    </article>
  );
}