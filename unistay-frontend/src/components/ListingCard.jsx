import { Link } from "react-router-dom";
import { GENDER_LABELS, ROOM_TYPES, formatStartingRent, imageUrl } from "../utils/format";
import useWishlist from "../hooks/useWishlist";
import useCompare from "../hooks/useCompare";
import { BookmarkIcon, CheckIcon, PinIcon, ScaleIcon } from "./Icons";

// GeoJSON stores [longitude, latitude]. Google Maps needs latitude first.
function directionsUrl(listing) {
  const coords = listing.location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export default function ListingCard({ listing, campusOrigin = null }) {
  const { canUseWishlist, isSaved, toggleSave, busyId } = useWishlist();
  const { isComparing, toggleCompare } = useCompare() || {};
  const saved = isSaved(listing._id);
  const comparing = isComparing ? isComparing(listing._id) : false;
  const saving = busyId === listing._id;
  const detailState = campusOrigin ? { campusOrigin } : undefined;

  const photo = listing.images?.[0];
  const directions = directionsUrl(listing);
  const verified = listing.host?.verificationStatus === "verified";

  return (
    <article className="ui-card-interactive group flex h-full flex-col overflow-hidden">
      <div className="relative overflow-hidden">
        <Link to={`/listings/${listing._id}`} state={detailState} className="block focus:outline-none">
          {photo ? (
            <img
              src={imageUrl(photo.url, 600)}
              alt={`Photo of ${listing.title}`}
              loading="lazy"
              className="h-52 w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-52 items-center justify-center bg-surface text-sm text-muted">
              No photos yet
            </div>
          )}
        </Link>

        {typeof listing.distanceKm === "number" && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink shadow-sm">
            <PinIcon className="h-3.5 w-3.5 text-brand" />
            <span>{listing.distanceKm} km</span>
          </span>
        )}

        {canUseWishlist && (
          <button
            type="button"
            disabled={saving}
            onClick={() => toggleSave(listing)}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
            className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-btn border px-2.5 py-1 text-xs font-semibold shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-dark ${
              saved
                ? "border-brand bg-brand text-white"
                : "border-ink/15 bg-white/95 text-ink hover:border-brand hover:text-brand-dark"
            }`}
          >
            <BookmarkIcon className="h-3.5 w-3.5" filled={saved} />
            <span>{saved ? "Saved" : "Save"}</span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg font-bold leading-snug text-ink">
          <Link
            to={`/listings/${listing._id}`}
            state={detailState}
            className="hover:text-brand hover:underline focus:outline-none focus:ring-2 focus:ring-brand-dark"
          >
            {listing.title}
          </Link>
        </h2>

        <p className="mt-1 line-clamp-1 text-sm text-muted">{listing.address}</p>

        <p className="mt-3 flex items-center gap-2 font-heading text-xl font-bold text-ink">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
          <span>{formatStartingRent(listing)}</span>
        </p>

        <p className="mt-1.5 text-sm text-muted">
          {ROOM_TYPES[listing.roomType] || listing.roomType} ·{" "}
          {GENDER_LABELS[listing.genderPreference] || listing.genderPreference} ·{" "}
          {listing.messAvailable ? "Mess available" : "No mess"}
        </p>

        {(typeof listing.trustScore === "number" || typeof listing.matchScore === "number") && (
          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            {typeof listing.trustScore === "number" && (
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-ink">
                Trust {listing.trustScore}/100
              </span>
            )}
            {typeof listing.matchScore === "number" && (
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-brand-dark">
                Match {listing.matchScore}%
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3.5">
          {verified ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-verified">
              <CheckIcon className="h-3.5 w-3.5" />
              <span>Verified</span>
            </span>
          ) : (
            <Link
              to={`/listings/${listing._id}`}
              state={detailState}
              className="text-xs font-semibold text-brand hover:text-brand-dark hover:underline"
            >
              View details
            </Link>
          )}

          <div className="flex items-center gap-3">
            {toggleCompare && (
              <button
                type="button"
                onClick={() => toggleCompare(listing)}
                aria-pressed={comparing}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                  comparing
                    ? "bg-brand text-white"
                    : "bg-brand-soft/80 text-brand-dark hover:bg-brand-soft"
                }`}
              >
                <ScaleIcon className="h-3 w-3" />
                <span>{comparing ? "Comparing" : "Compare"}</span>
              </button>
            )}

            {directions && (
              <a
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Get directions to ${listing.title} (opens Google Maps in a new tab)`}
                className="text-xs font-medium text-muted underline hover:text-brand focus:outline-none focus:ring-2 focus:ring-brand-dark"
              >
                Get directions
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}