import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../../api/client";
import ListingsMap from "../../components/ListingsMap";
import { imageUrl } from "../../utils/format";

const MAX_IMAGES = 8;
const SHARING_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8];
const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const STANDARD_AMENITIES = [
  "Wi-Fi",
  "Washing Machine",
  "Power Backup",
  "Refrigerator",
  "TV",
  "Lift",
  "RO Water",
  "CCTV",
  "24x7 Security",
  "Parking",
  "Study Table",
  "Attached Bathroom",
  "Geyser",
  "AC",
];

const EMPTY = {
  title: "",
  description: "",
  address: "",
  latitude: "",
  longitude: "",
  roomType: "single",
  genderPreference: "any",
  messAvailable: false,
  deposit: "",
  messCharge: "",
  semesterFrom: "",
  semesterTo: "",
  amenities: "",
};

export default function ListingForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [sharingOptions, setSharingOptions] = useState([{ sharing: "1", rent: "" }]);
  const [existingImages, setExistingImages] = useState([]);
  const [removeImageIds, setRemoveImageIds] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [mapQuery, setMapQuery] = useState("");
  const [mapHits, setMapHits] = useState([]);
  const [mapSearching, setMapSearching] = useState(false);
  const [error, setError] = useState("");

  // The public detail endpoint only returns live listings, so edit loads from "my listings".
  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    api
      .get("/listings/mine")
      .then((res) => {
        if (cancelled) return;
        const l = res.data.properties.find((p) => p._id === id);
        if (!l) {
          setError("Listing not found");
          return;
        }
        setForm({
          title: l.title,
          description: l.description,
          address: l.address,
          latitude: String(l.location.coordinates[1]),
          longitude: String(l.location.coordinates[0]),
          roomType: l.roomType,
          genderPreference: l.genderPreference,
          messAvailable: Boolean(l.messAvailable),
          deposit: l.deposit ? String(l.deposit) : "",
          messCharge: l.messCharge ? String(l.messCharge) : "",
          semesterFrom: l.semesterAvailability?.from || "",
          semesterTo: l.semesterAvailability?.to || "",
          amenities: (l.amenities || []).join(", "),
        });
        setSharingOptions(
          l.sharingOptions?.length
            ? l.sharingOptions.map((o) => ({ sharing: String(o.sharing), rent: String(o.rent) }))
            : [{ sharing: String(l.occupancy || 1), rent: String(l.rent) }] // listing created before sharing options existed
        );
        setExistingImages(l.images || []);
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
  }, [id, isEdit]);

  function toggleAmenity(item) {
    const current = form.amenities
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
    const exists = current.some((a) => a.toLowerCase() === item.toLowerCase());
    const next = exists
      ? current.filter((a) => a.toLowerCase() !== item.toLowerCase())
      : [...current, item];
    setForm((f) => ({ ...f, amenities: next.join(", ") }));
  }

  function updateOption(index, key, value) {
    setSharingOptions((opts) => opts.map((o, i) => (i === index ? { ...o, [key]: value } : o)));
  }

  function addOption() {
    setSharingOptions((opts) => {
      const used = new Set(opts.map((o) => o.sharing));
      const next = SHARING_CHOICES.find((n) => !used.has(String(n))) || 1;
      return [...opts, { sharing: String(next), rent: "" }];
    });
  }

  function removeOption(index) {
    setSharingOptions((opts) => opts.filter((_, i) => i !== index));
  }

  function handleChange(e) {
    const { name, type, checked, value } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  function toggleRemoveImage(publicId) {
    setRemoveImageIds((prev) =>
      prev.includes(publicId) ? prev.filter((x) => x !== publicId) : [...prev, publicId]
    );
  }

  function handleFiles(e) {
    const picked = Array.from(e.target.files);
    const keptExisting = existingImages.length - removeImageIds.length;
    const room = MAX_IMAGES - keptExisting;

    if (picked.length > room) {
      setError(`You can add at most ${room} more photo${room === 1 ? "" : "s"}.`);
      e.target.value = "";
      return;
    }
    if (picked.some((f) => !TYPES.includes(f.type))) {
      setError("Photos must be JPG, PNG or WebP.");
      e.target.value = "";
      return;
    }
    if (picked.some((f) => f.size > MAX_SIZE)) {
      setError("Each photo must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setError("");
    setFiles(picked);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanOptions = sharingOptions.map((o) => ({ sharing: Number(o.sharing), rent: Number(o.rent) }));
    if (cleanOptions.some((o) => !(o.rent > 0))) {
      setError("Enter a rent for every sharing type.");
      return;
    }
    if (new Set(cleanOptions.map((o) => o.sharing)).size !== cleanOptions.length) {
      setError("Each sharing type can be added only once.");
      return;
    }
    setSubmitting(true);

    const data = new FormData();
    data.append("title", form.title);
    data.append("description", form.description);
    data.append("address", form.address);
    data.append("latitude", form.latitude);
    data.append("longitude", form.longitude);
    data.append("sharingOptions", JSON.stringify(cleanOptions));
    data.append("roomType", form.roomType);
    data.append("occupancy", String(Math.max(...cleanOptions.map((o) => o.sharing))));
    data.append("genderPreference", form.genderPreference);
    data.append("messAvailable", String(form.messAvailable));
    data.append("deposit", form.deposit || "0");
    data.append("messCharge", form.messAvailable ? form.messCharge || "0" : "0");
    data.append("semesterFrom", form.semesterFrom);
    data.append("semesterTo", form.semesterTo);
    form.amenities
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean)
      .forEach((a) => data.append("amenities", a));
    removeImageIds.forEach((pid) => data.append("removeImageIds", pid));
    files.forEach((f) => data.append("images", f));

    try {
      if (isEdit) {
        await api.put(`/listings/${id}`, data);
      } else {
        await api.post("/listings", data);
      }
      navigate("/host/listings", {
        state: {
          message: isEdit
            ? "Listing updated. It is waiting for admin review again."
            : "Listing created. It will appear to students after admin review.",
        },
      });
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  const parsedLat = Number(form.latitude);
  const parsedLng = Number(form.longitude);
  const pickerPosition =
    form.latitude !== "" &&
    form.longitude !== "" &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng)
      ? [parsedLat, parsedLng]
      : [12.9538, 77.5737];

  async function searchMapArea() {
    if (mapQuery.trim().length < 2) return;
    setMapSearching(true);
    setError("");
    try {
      const res = await api.get("/places/search", { params: { q: mapQuery.trim() } });
      setMapHits(res.data.places || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setMapSearching(false);
    }
  }

  if (loading) return <p className="text-sm text-muted">Loading listing</p>;

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <p>
          <Link to="/host/listings" className="text-sm font-semibold text-brand underline">
            Back to my listings
          </Link>
        </p>
        <h1 className="mt-2 text-3xl font-bold text-ink">
          {isEdit ? "Edit listing" : "Add a listing"}
        </h1>
        <p className="mt-1 text-sm text-ink/75">
          Provide accurate details, coordinates, and photos for student review.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="ui-card space-y-5 p-6 sm:p-8">
        {error && (
          <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-900">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="title" className="text-sm font-semibold text-ink">Title</label>
          <input id="title" name="title" type="text" required minLength={5} maxLength={120} value={form.title} onChange={handleChange} className="ui-input" />
        </div>

        <div>
          <label htmlFor="description" className="text-sm font-semibold text-ink">Description</label>
          <textarea id="description" name="description" required minLength={20} maxLength={2000} rows={5} value={form.description} onChange={handleChange} className="ui-input" />
          <p className="mt-1 text-xs text-ink/75">At least 20 characters.</p>
        </div>

        <div>
          <label htmlFor="address" className="text-sm font-semibold text-ink">Address</label>
          <input id="address" name="address" type="text" required minLength={5} maxLength={300} value={form.address} onChange={handleChange} className="ui-input" />
        </div>

        <div className="space-y-3 rounded-btn border border-ink/10 bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">Pick property location on OpenStreetMap</p>
            <span className="text-xs text-muted">Click on the map to set coordinates</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <label htmlFor="map-area-jump" className="sr-only">
              Jump map to locality or city
            </label>
            <input
              id="map-area-jump"
              type="search"
              value={mapQuery}
              onChange={(e) => setMapQuery(e.target.value)}
              placeholder="Jump map to locality, college, or city in India"
              className="ui-input mt-0 min-w-0 flex-1"
            />
            <button
              type="button"
              disabled={mapSearching}
              onClick={searchMapArea}
              className="ui-btn-outline px-3.5 py-2 text-xs"
            >
              {mapSearching ? "Searching" : "Find on map"}
            </button>
          </div>

          {mapHits.length > 0 && (
            <ul className="space-y-1.5">
              {mapHits.slice(0, 4).map((hit, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((f) => ({
                        ...f,
                        latitude: hit.latitude.toFixed(6),
                        longitude: hit.longitude.toFixed(6),
                      }));
                      setMapHits([]);
                    }}
                    className="w-full rounded-btn border border-ink/15 bg-white px-3 py-1.5 text-left text-xs font-medium text-ink hover:border-brand"
                  >
                    {hit.name}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <ListingsMap
            pickerPosition={pickerPosition}
            onSelectLocation={(pickedLat, pickedLng) =>
              setForm((f) => ({
                ...f,
                latitude: pickedLat.toFixed(6),
                longitude: pickedLng.toFixed(6),
              }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="latitude" className="text-sm font-semibold text-ink">Latitude</label>
              <input id="latitude" name="latitude" type="number" step="any" required min="-90" max="90" value={form.latitude} onChange={handleChange} className="ui-input" />
            </div>
            <div>
              <label htmlFor="longitude" className="text-sm font-semibold text-ink">Longitude</label>
              <input id="longitude" name="longitude" type="number" step="any" required min="-180" max="180" value={form.longitude} onChange={handleChange} className="ui-input" />
            </div>
          </div>
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-ink">Rent per sharing type (Rs. per month)</legend>
          <p className="text-xs text-ink/75">
            Example: 1 sharing 10000 and 2 sharing 15000. Add one row for each room type you offer.
          </p>
          {sharingOptions.map((o, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
              <div>
                <label htmlFor={`sharing-${i}`} className="text-xs font-semibold text-ink">Sharing</label>
                <select id={`sharing-${i}`} value={o.sharing} onChange={(e) => updateOption(i, "sharing", e.target.value)} className="ui-input">
                  {SHARING_CHOICES.map((n) => (
                    <option key={n} value={n}>{n} sharing</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`sharing-rent-${i}`} className="text-xs font-semibold text-ink">Rent (Rs.)</label>
                <input id={`sharing-rent-${i}`} type="number" min="1" required value={o.rent} onChange={(e) => updateOption(i, "rent", e.target.value)} className="ui-input" />
              </div>
              {sharingOptions.length > 1 ? (
                <button type="button" onClick={() => removeOption(i)} className="ui-btn-outline px-3 py-2 text-xs">
                  Remove
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
          {sharingOptions.length < SHARING_CHOICES.length && (
            <button type="button" onClick={addOption} className="ui-chip">
              Add another sharing type
            </button>
          )}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="roomType" className="text-sm font-semibold text-ink">Room type</label>
            <select id="roomType" name="roomType" value={form.roomType} onChange={handleChange} className="ui-input">
              <option value="single">Single room</option>
              <option value="shared">Shared room</option>
              <option value="flat">Flat</option>
            </select>
          </div>
          <div>
            <label htmlFor="genderPreference" className="text-sm font-semibold text-ink">Suitable for</label>
            <select id="genderPreference" name="genderPreference" value={form.genderPreference} onChange={handleChange} className="ui-input">
              <option value="any">Open to all</option>
              <option value="male">Boys only</option>
              <option value="female">Girls only</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-md border border-ink/15 bg-surface px-3.5 py-2.5">
          <input id="messAvailable" name="messAvailable" type="checkbox" checked={form.messAvailable} onChange={handleChange} />
          <label htmlFor="messAvailable" className="text-sm font-semibold text-ink">Mess (food) available</label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="deposit" className="text-sm font-semibold text-ink">Security deposit (Rs., optional)</label>
            <input id="deposit" name="deposit" type="number" min="0" value={form.deposit} onChange={handleChange} className="ui-input" />
          </div>
          {form.messAvailable && (
            <div>
              <label htmlFor="messCharge" className="text-sm font-semibold text-ink">Mess charge per month (Rs., optional)</label>
              <input id="messCharge" name="messCharge" type="number" min="0" value={form.messCharge} onChange={handleChange} className="ui-input" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">Quick semester slots:</span>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, semesterFrom: "2027-07", semesterTo: "2027-12" }))}
              className="ui-chip"
            >
              July to December
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, semesterFrom: "2027-01", semesterTo: "2027-06" }))}
              className="ui-chip"
            >
              January to June
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="semesterFrom" className="text-sm font-semibold text-ink">Available from (YYYY-MM)</label>
              <input id="semesterFrom" name="semesterFrom" type="text" placeholder="2027-01" maxLength={20} value={form.semesterFrom} onChange={handleChange} className="ui-input" />
            </div>
            <div>
              <label htmlFor="semesterTo" className="text-sm font-semibold text-ink">Available until (YYYY-MM)</label>
              <input id="semesterTo" name="semesterTo" type="text" placeholder="2027-06" maxLength={20} value={form.semesterTo} onChange={handleChange} className="ui-input" />
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-ink">Amenities</p>
          <div className="flex flex-wrap gap-2">
            {STANDARD_AMENITIES.map((item) => {
              const selected = form.amenities
                .split(",")
                .map((a) => a.trim().toLowerCase())
                .includes(item.toLowerCase());
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  aria-pressed={selected}
                  className={selected ? "ui-chip-active" : "ui-chip"}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <div>
            <label htmlFor="amenities" className="text-xs font-semibold uppercase tracking-wide text-muted">
              Additional amenities (comma-separated)
            </label>
            <input id="amenities" name="amenities" type="text" value={form.amenities} onChange={handleChange} className="ui-input" />
          </div>
        </div>

        {existingImages.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-ink">Current photos</p>
            <ul className="mt-2 flex flex-wrap gap-3">
              {existingImages.map((img, i) => {
                const marked = removeImageIds.includes(img.publicId);
                return (
                  <li key={img.publicId} className="space-y-1">
                    <img
                      src={imageUrl(img.url, 200)}
                      alt={`Current photo ${i + 1}`}
                      className={`h-16 w-24 rounded-md border border-ink/10 object-cover transition-opacity ${
                        marked ? "opacity-35" : ""
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => toggleRemoveImage(img.publicId)}
                      className={`block w-full rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                        marked
                          ? "bg-amber-100 text-amber-900"
                          : "bg-red-50 text-red-700 hover:bg-red-100"
                      }`}
                    >
                      {marked ? "Undo" : "Remove"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div>
          <label htmlFor="images" className="text-sm font-semibold text-ink">
            {isEdit ? "Add more photos" : "Photos"}
          </label>
          <input id="images" name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFiles} className="mt-1.5 block w-full text-sm" />
          <p className="mt-1 text-xs text-ink/75">Up to {MAX_IMAGES} photos in total, JPG, PNG or WebP, 5 MB each.</p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="ui-btn-brand w-full py-2.5"
        >
          {submitting ? "Saving" : isEdit ? "Save changes" : "Create listing"}
        </button>
      </form>
    </section>
  );
}