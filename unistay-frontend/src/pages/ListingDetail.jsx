import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import useAuth from "../hooks/useAuth";
import useWishlist from "../hooks/useWishlist";
import useToast from "../hooks/useToast";
import useCompare from "../hooks/useCompare";
import ListingsMap from "../components/ListingsMap";
import ScoreBreakdown from "../components/ScoreBreakdown";
import BudgetCalculator from "../components/BudgetCalculator";
import VisitRequestForm from "../components/VisitRequestForm";
import { GENDER_LABELS, ROOM_TYPES, formatStartingRent, imageUrl } from "../utils/format";
import {
  BookmarkIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ExpandIcon,
  MailIcon,
  PinIcon,
  ScaleIcon,
  StarIcon,
} from "../components/Icons";

// GeoJSON stores [longitude, latitude]. Google Maps needs latitude first.
function directionsUrl(listing) {
  const coords = listing.location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export default function ListingDetail() {
  const { id } = useParams();
  const routeLocation = useLocation();
  const origin = routeLocation.state?.campusOrigin || {
    lat: 12.9538,
    lng: 77.5737,
    place: "BIT Basavanagudi",
  };
  const { user } = useAuth();
  const explicitOrigin = routeLocation.state?.campusOrigin;
  const scoreLat = explicitOrigin?.lat;
  const scoreLng = explicitOrigin?.lng;
  const scoreOrigin = useMemo(
    () => (scoreLat !== undefined && scoreLng !== undefined ? { lat: scoreLat, lng: scoreLng } : undefined),
    [scoreLat, scoreLng]
  );
  const { canUseWishlist, isSaved, toggleSave, busyId } = useWishlist();
  const toast = useToast();
  const { isComparing, toggleCompare } = useCompare() || {};
  const inquiryInputRef = useRef(null);
  const routeCacheRef = useRef(new Map());

  const [listing, setListing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [canReview, setCanReview] = useState(false);
  const [reviewHint, setReviewHint] = useState("");

  const [moveInDate, setMoveInDate] = useState("");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState("");
  const [inquirySent, setInquirySent] = useState(false);

  const [routeInfo, setRouteInfo] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportDone, setReportDone] = useState(false);
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.get(`/listings/${id}`, { params: scoreOrigin }),
      api.get(`/listings/${id}/reviews`).catch(() => ({
        data: { reviews: [], averageRating: 0 },
      })),
    ])
      .then(([listingRes, reviewsRes]) => {
        if (cancelled) return;
        setListing(listingRes.data.property);
        setReviews(reviewsRes.data.reviews || []);
        setAverageRating(reviewsRes.data.averageRating || 0);
        setCanReview(Boolean(reviewsRes.data.canReview));
        setReviewHint(reviewsRes.data.reviewHint || "");
        setActivePhoto(0);
        setError("");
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
  }, [id, scoreOrigin]);

  const photoCount = listing?.images?.length || 0;
  useEffect(() => {
    if (!lightboxOpen || photoCount === 0) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowRight") setActivePhoto((i) => (i + 1) % photoCount);
      else if (e.key === "ArrowLeft") setActivePhoto((i) => (i - 1 + photoCount) % photoCount);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, photoCount]);

  if (loading) return <p className="text-sm text-muted">Loading listing</p>;

  if (error || !listing) {
    return (
      <section className="ui-card p-6">
        <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error || "Listing not found"}
        </p>
        <p className="mt-4">
          <Link to="/listings" className="font-semibold text-brand hover:underline">
            Back to all listings
          </Link>
        </p>
      </section>
    );
  }

  const images = listing.images || [];
  const verified = listing.host?.verificationStatus === "verified";
  const { from, to } = listing.semesterAvailability || {};
  const directions = directionsUrl(listing);
  const saved = isSaved(listing._id);
  const saving = busyId === listing._id;

  function scrollToInquiry() {
    inquiryInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    inquiryInputRef.current?.focus();
  }

  async function handleInquirySubmit(e) {
    e.preventDefault();
    setInquiryError("");
    setInquirySubmitting(true);
    try {
      await api.post("/inquiries", {
        propertyId: listing._id,
        moveInDate: moveInDate.trim(),
        message: inquiryMessage.trim(),
      });
      setInquirySent(true);
      setMoveInDate("");
      setInquiryMessage("");
      toast?.showToast("Inquiry sent to the host.", "success");
    } catch (err) {
      setInquiryError(errorMessage(err));
    } finally {
      setInquirySubmitting(false);
    }
  }

  async function handleCheckRoute() {
    const coords = listing?.location?.coordinates;
    if (!Array.isArray(coords) || coords.length !== 2) return;
    const [destLng, destLat] = coords;
    const cacheKey = `${origin.lat},${origin.lng}->${destLat},${destLng}`;
    const cached = routeCacheRef.current.get(cacheKey);
    if (cached) {
      setRouteInfo(cached);
      setRouteError("");
      return;
    }

    setRouteLoading(true);
    setRouteError("");
    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destLng},${destLat}?overview=false`
      );
      if (!res.ok) throw new Error("Routing service unavailable");
      const data = await res.json();
      const route = data.routes?.[0];
      if (!route) throw new Error("No road route found");
      const computed = {
        km: (route.distance / 1000).toFixed(2),
        mins: Math.max(1, Math.round(route.duration / 60)),
      };
      routeCacheRef.current.set(cacheKey, computed);
      setRouteInfo(computed);
    } catch {
      setRouteError("Could not calculate road route right now. Use Get directions for Google Maps.");
    } finally {
      setRouteLoading(false);
    }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    setReportError("");
    setReportSubmitting(true);
    try {
      await api.post(`/listings/${listing._id}/report`, {
        reason: reportReason.trim(),
      });
      setReportDone(true);
      setReportOpen(false);
      setReportReason("");
      toast?.showToast("Listing reported for admin review.", "success");
    } catch (err) {
      setReportError(errorMessage(err));
    } finally {
      setReportSubmitting(false);
    }
  }

  return (
    <article className="space-y-6 pb-20 lg:pb-6">
      <p>
        <Link to="/listings" className="text-sm font-semibold text-brand hover:text-brand-dark hover:underline">
          Back to all listings
        </Link>
      </p>

      {listing.status !== "active" && (
        <div
          role="status"
          className="rounded-btn border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
        >
          <strong>Preview mode:</strong> This listing currently has status{" "}
          <span className="font-semibold uppercase">{listing.status}</span> and is not visible in student search.
        </div>
      )}

      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 pb-5">
        <div>
          <span className="inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
            {ROOM_TYPES[listing.roomType] || listing.roomType}
          </span>
          <h1 className="mt-2.5 text-3xl font-bold text-ink sm:text-4xl">{listing.title}</h1>
          <p className="mt-2 flex items-start gap-2 text-sm text-muted">
            <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>{listing.address}</span>
          </p>
        </div>

        {verified && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-verified">
            <CheckIcon className="h-4 w-4" />
            <span>Verified host</span>
          </span>
        )}
      </header>

            {listing.listedBy && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-btn border border-ink/10 bg-surface px-4 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Listed by</p>
            <p className="text-base font-semibold text-ink">{listing.listedBy.name}</p>
          </div>
          {listing.listedBy.phone ? (
            <a
              href={`tel:${listing.listedBy.phone.replace(/[^\d+]/g, "")}`}
              className="ui-btn-outline px-3.5 py-2 text-sm"
            >
              Call {listing.listedBy.phone}
            </a>
          ) : user ? (
            <span className="text-xs text-muted">Contact number not provided. Use the inquiry form.</span>
          ) : (
            <Link to="/login" className="text-sm font-semibold text-brand underline">
              Sign in to see the contact number
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-8 lg:col-span-8">
          <div>
            {images.length > 0 ? (
              <>
                <div className="group relative overflow-hidden rounded-card border border-ink/10 bg-white shadow-sm">
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label={`Open full-screen photo ${activePhoto + 1} of ${images.length}`}
                    className="block w-full focus:outline-none focus:ring-2 focus:ring-brand-dark"
                  >
                    <img
                      src={imageUrl(images[activePhoto].url, 1000)}
                      alt={`Photo ${activePhoto + 1} of ${images.length}: ${listing.title}`}
                      className="h-80 w-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.01] sm:h-96"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-ink"
                  >
                    <ExpandIcon className="h-3.5 w-3.5" />
                    <span>
                      View gallery ({activePhoto + 1}/{images.length})
                    </span>
                  </button>
                </div>
                {images.length > 1 && (
                  <ul className="mt-3 flex flex-wrap gap-2.5" aria-label="Choose a photo">
                    {images.map((img, i) => (
                      <li key={img.publicId}>
                        <button
                          type="button"
                          onClick={() => setActivePhoto(i)}
                          aria-label={`Show photo ${i + 1}`}
                          aria-pressed={i === activePhoto}
                          className={`overflow-hidden rounded-btn border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-dark ${
                            i === activePhoto ? "border-brand" : "border-transparent opacity-75 hover:opacity-100"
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
              <div className="flex h-80 items-center justify-center rounded-card border border-ink/10 bg-white text-sm text-muted">
                No photos yet
              </div>
            )}
          </div>

          <section className="ui-card p-6">
            <h2 className="text-xl font-bold text-ink">About this place</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink">
              {listing.description}
            </p>
          </section>

          {listing.amenities?.length > 0 && (
            <section className="ui-card p-6">
              <h2 className="text-xl font-bold text-ink">Amenities</h2>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {listing.amenities.map((a) => (
                  <li
                    key={a}
                    className="flex items-center gap-2 rounded-btn border border-ink/10 bg-surface px-3 py-2 text-sm font-medium text-ink"
                  >
                    <CheckIcon className="h-4 w-4 shrink-0 text-brand" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="ui-card p-6" aria-label="Property location map">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-ink">Location on map</h2>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={routeLoading}
                  onClick={handleCheckRoute}
                  className="ui-btn-outline px-3 py-1.5 text-xs"
                >
                  {routeLoading ? "Calculating" : `Estimate road distance from ${origin.place}`}
                </button>
                {directions && (
                  <a
                    href={directions}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-brand hover:text-brand-dark hover:underline"
                  >
                    Get directions
                  </a>
                )}
              </div>
            </div>
            {routeInfo && (
              <p className="mb-3 text-xs font-semibold text-brand-dark">
                Estimated road route from {origin.place}: {routeInfo.km} km (~{routeInfo.mins} min drive)
              </p>
            )}
            {routeError && (
              <p className="mb-3 text-xs text-muted">{routeError}</p>
            )}
            <ListingsMap singleListing={listing} />
          </section>

          <BudgetCalculator listing={listing} />

          <section className="ui-card p-6" aria-label="Verified student reviews">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ink">Verified student reviews</h2>
                <p className="mt-1 text-sm text-muted">
                  {reviews.length === 0
                    ? "No verified student reviews yet."
                    : `${averageRating} out of 5 from ${reviews.length} verified review${
                        reviews.length === 1 ? "" : "s"
                      }`}
                </p>
              </div>
              {reviews.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm font-bold text-brand-dark">
                  <StarIcon className="h-4 w-4" filled />
                  <span>{averageRating} / 5</span>
                </span>
              )}
            </div>

            {user?.role === "student" && !canReview && reviewHint && (
              <p className="mt-4 rounded-md border border-ink/10 bg-surface p-3 text-sm text-ink/80">{reviewHint}</p>
            )}

            {user?.role === "student" && canReview && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setReviewError("");
                    setReviewSubmitting(true);
                    try {
                      const res = await api.post(`/listings/${listing._id}/reviews`, {
                        rating: Number(reviewRating),
                        comment: reviewComment.trim(),
                      });
                      const updated = [res.data.review, ...reviews];
                      setReviews(updated);
                      setAverageRating(
                        Number(
                          (
                            updated.reduce((sum, r) => sum + r.rating, 0) /
                            updated.length
                          ).toFixed(1)
                        )
                      );
                      setReviewComment("");
                      setReviewRating("5");
                      setCanReview(false);
                      setReviewHint("You have already reviewed this listing.");
                    } catch (err) {
                      setReviewError(errorMessage(err));
                    } finally {
                      setReviewSubmitting(false);
                    }
                  }}
                  className="mt-5 space-y-3 rounded-btn border border-ink/10 bg-surface p-4"
                >
                  <h3 className="text-base font-bold text-ink">Write a verified review</h3>
                  {reviewError && (
                    <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                      {reviewError}
                    </p>
                  )}
                  <div>
                    <label htmlFor="reviewRating" className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Rating
                    </label>
                    <select
                      id="reviewRating"
                      value={reviewRating}
                      onChange={(e) => setReviewRating(e.target.value)}
                      className="ui-input"
                    >
                      <option value="5">5 - Excellent</option>
                      <option value="4">4 - Good</option>
                      <option value="3">3 - Fair</option>
                      <option value="2">2 - Poor</option>
                      <option value="1">1 - Very poor</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reviewComment" className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Your review
                    </label>
                    <textarea
                      id="reviewComment"
                      rows={3}
                      required
                      minLength={10}
                      maxLength={1000}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share your experience about the room, facilities, and locality"
                      className="ui-input"
                    />
                  </div>
                  <button type="submit" disabled={reviewSubmitting} className="ui-btn-primary">
                    {reviewSubmitting ? "Posting" : "Post review"}
                  </button>
                </form>
              )}

            {reviews.length > 0 && (
              <ul className="mt-5 space-y-3">
                {reviews.map((r) => {
                  const canDelete =
                    user?.role === "admin" ||
                    String(r.student?._id) === String(user?.id || user?._id);

                  return (
                    <li
                      key={r._id}
                      className="rounded-btn border border-ink/10 bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-ink">
                              {r.student?.name || "Student"}
                            </span>
                            {r.student?.isVerified && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-verified">
                                <CheckIcon className="h-3 w-3" />
                                <span>Verified</span>
                              </span>
                            )}
                          </div>
                          <div
                            className="mt-1 flex items-center gap-0.5 text-amber-600"
                            aria-label={`Rated ${r.rating} out of 5`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => (
                              <StarIcon
                                key={star}
                                className="h-4 w-4"
                                filled={star <= r.rating}
                              />
                            ))}
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await api.delete(
                                  `/listings/${listing._id}/reviews/${r._id}`
                                );
                                const updated = reviews.filter((x) => x._id !== r._id);
                                setReviews(updated);
                                setAverageRating(
                                  updated.length > 0
                                    ? Number(
                                        (
                                          updated.reduce((sum, x) => sum + x.rating, 0) /
                                          updated.length
                                        ).toFixed(1)
                                      )
                                    : 0
                                );
                              } catch (err) {
                                setReviewError(errorMessage(err));
                              }
                            }}
                            className="text-xs font-semibold text-red-700 underline hover:text-red-900"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm text-ink">
                        {r.comment}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:col-span-4">
          <div className="ui-card p-6 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Monthly rent
            </p>
            <p className="mt-1 flex items-center gap-2 font-heading text-2xl font-bold text-ink">
              <span className="inline-block h-3 w-3 rounded-full bg-accent" aria-hidden="true" />
           <span>{formatStartingRent(listing)}</span>
            </p>

            {listing.sharingOptions?.length > 0 && (
              <ul className="mt-3 divide-y divide-ink/10 rounded-btn border border-ink/10 text-sm">
                {listing.sharingOptions.map((o) => (
                  <li key={o.sharing} className="flex justify-between gap-4 px-3 py-2">
                    <span className="text-muted">{o.sharing} sharing</span>
                    <span className="font-semibold text-ink">
                      Rs. {Number(o.rent).toLocaleString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10 text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">Room type</dt>
                <dd className="font-semibold text-ink">{ROOM_TYPES[listing.roomType]}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">Occupancy</dt>
                <dd className="font-semibold text-ink">{listing.occupancy}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">Suitable for</dt>
                <dd className="font-semibold text-ink">{GENDER_LABELS[listing.genderPreference]}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">Mess</dt>
                <dd className="font-semibold text-ink">
                  {listing.messAvailable ? "Available" : "Not available"}
                </dd>
              </div>
              {(from || to) && (
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">Available</dt>
                  <dd className="font-semibold text-ink">
                    {from || "?"} to {to || "?"}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              {verified ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-verified">
                  <CheckIcon className="h-3.5 w-3.5" />
                  <span>Verified host</span>
                </span>
              ) : (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  Host verification pending
                </span>
              )}

              {typeof listing.host?.responseRate === "number" && listing.host.responseRate > 0 && (
                <span className="text-xs font-semibold text-muted">
                  Response rate: {listing.host.responseRate}%
                </span>
              )}
            </div>

            <ScoreBreakdown listing={listing} />

            <div className="mt-4 space-y-2.5">
              {canUseWishlist && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => toggleSave(listing)}
                  aria-pressed={saved}
                  className={saved ? "ui-btn-outline w-full" : "ui-btn-primary w-full"}
                >
                  <BookmarkIcon className="h-4 w-4" filled={saved} />
                  <span>{saved ? "Saved in wishlist" : "Save to wishlist"}</span>
                </button>
              )}

              {toggleCompare && (
                <button
                  type="button"
                  onClick={() => toggleCompare(listing)}
                  aria-pressed={isComparing ? isComparing(listing._id) : false}
                  className="ui-btn-outline w-full"
                >
                  <ScaleIcon className="h-4 w-4" />
                  <span>
                    {isComparing && isComparing(listing._id)
                      ? "Remove from comparison"
                      : "Compare side-by-side"}
                  </span>
                </button>
              )}

              {directions && (
                <a
                  href={directions}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Get directions to ${listing.title} (opens Google Maps in a new tab)`}
                  className="ui-btn-outline w-full"
                >
                  <PinIcon className="h-4 w-4" />
                  <span>Get directions</span>
                </a>
              )}
            </div>

            {!user && (
              <div className="mt-5 rounded-btn border border-brand/20 bg-brand-soft/40 p-4 text-xs text-ink">
                <p className="font-semibold text-ink">
                  Want to book, save, or read personalized match scores?
                </p>
                <p className="mt-1 text-muted">
                  Sign in with your verified student account to message the host or save to wishlist.
                </p>
                <Link
                  to="/login"
                  state={{ from: `/listings/${listing._id}`, roleHint: "student" }}
                  className="ui-btn-primary mt-3 w-full text-center text-xs"
                >
                  Log in as student
                </Link>
              </div>
            )}

            {canUseWishlist && (
              <form
                id="inquiry-section"
                onSubmit={handleInquirySubmit}
                className="mt-6 space-y-3 border-t border-ink/10 pt-5"
              >
                <div className="flex items-center gap-2">
                  <MailIcon className="h-4 w-4 text-brand" />
                  <h2 className="text-base font-bold text-ink">Inquire about this stay</h2>
                </div>

                {inquirySent && (
                  <div
                    role="status"
                    className="rounded-btn border border-green-200 bg-green-50 p-3 text-xs text-ink"
                  >
                    <p className="font-semibold text-verified">
                      Inquiry sent to the host.
                    </p>
                    <Link
                      to="/inquiries"
                      className="mt-1 inline-block font-semibold text-brand underline"
                    >
                      View my inquiries
                    </Link>
                  </div>
                )}

                {inquiryError && (
                  <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {inquiryError}
                  </p>
                )}

                <div>
                  <label htmlFor="moveInDate" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Expected move-in (optional)
                  </label>
                  <input
                    id="moveInDate"
                    type="text"
                    maxLength={40}
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    placeholder="For example: July 2027"
                    className="ui-input"
                  />
                </div>

                <div>
                  <label htmlFor="inquiryMessage" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Message to host
                  </label>
                  <textarea
                    ref={inquiryInputRef}
                    id="inquiryMessage"
                    rows={3}
                    required
                    minLength={10}
                    maxLength={1000}
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    placeholder="Ask about room availability, visit timing, or deposit details"
                    className="ui-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={inquirySubmitting}
                  className="ui-btn-primary w-full"
                >
                  {inquirySubmitting ? "Sending" : "Inquire"}
                </button>
              </form>
            )}

            {user?.role === "student" && <VisitRequestForm listingId={listing._id} user={user} />}
            {canUseWishlist && listing.status === "active" && (
              <div className="mt-5 border-t border-ink/10 pt-4">
                {reportDone ? (
                  <p className="text-xs font-semibold text-verified">
                    Report submitted for admin review.
                  </p>
                ) : !reportOpen ? (
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="text-xs font-semibold text-muted underline hover:text-red-700"
                  >
                    Report inaccurate listing
                  </button>
                ) : (
                  <form onSubmit={handleReportSubmit} className="space-y-2.5">
                    <label htmlFor="report-reason" className="text-xs font-semibold text-ink">
                      Reason for reporting
                    </label>
                    {reportError && (
                      <p role="alert" className="text-xs text-red-700">{reportError}</p>
                    )}
                    <textarea
                      id="report-reason"
                      rows={2}
                      required
                      minLength={10}
                      maxLength={500}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Describe incorrect rent, photos, or address"
                      className="ui-input mt-0"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={reportSubmitting}
                        className="ui-btn-danger px-3 py-1.5 text-xs"
                      >
                        {reportSubmitting ? "Submitting" : "Submit report"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportOpen(false)}
                        className="ui-btn-outline px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {canUseWishlist && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-ink/10 bg-white px-4 py-3 shadow-lg lg:hidden">
          <div>
            <p className="font-heading text-lg font-bold text-ink">
              {formatStartingRent(listing)}
            </p>
          </div>
          <button type="button" onClick={scrollToInquiry} className="ui-btn-primary">
            Inquire
          </button>
        </div>
      )}

      {lightboxOpen && images.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo gallery for ${listing.title}`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <div className="flex w-full max-w-4xl items-center justify-between gap-4 pb-3 text-white">
            <span className="text-sm font-semibold">
              {listing.title} ({activePhoto + 1} / {images.length})
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo gallery"
              className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex w-full max-w-4xl items-center justify-center">
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setActivePhoto((i) => (i - 1 + images.length) % images.length)}
                aria-label="Previous photo"
                className="absolute left-2 rounded-full bg-ink/70 p-2 text-white hover:bg-ink focus:outline-none focus:ring-2 focus:ring-white"
              >
                <ChevronLeftIcon className="h-6 w-6" />
              </button>
            )}
            <img
              src={imageUrl(images[activePhoto].url, 1400)}
              alt={`Photo ${activePhoto + 1} of ${images.length}: ${listing.title}`}
              className="max-h-[75vh] w-auto rounded-card object-contain shadow-2xl"
            />
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setActivePhoto((i) => (i + 1) % images.length)}
                aria-label="Next photo"
                className="absolute right-2 rounded-full bg-ink/70 p-2 text-white hover:bg-ink focus:outline-none focus:ring-2 focus:ring-white"
              >
                <ChevronRightIcon className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}