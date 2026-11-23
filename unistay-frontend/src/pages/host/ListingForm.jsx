import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../../api/client";
import { imageUrl } from "../../utils/format";

const inputClass =
  "mt-1 w-full rounded-md border border-ink/40 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand";

const MAX_IMAGES = 8;
const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const EMPTY = {
  title: "",
  description: "",
  address: "",
  latitude: "",
  longitude: "",
  rent: "",
  roomType: "single",
  occupancy: "1",
  genderPreference: "any",
  messAvailable: false,
  semesterFrom: "",
  semesterTo: "",
  amenities: "",
};

export default function ListingForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [existingImages, setExistingImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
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
          rent: String(l.rent),
          roomType: l.roomType,
          occupancy: String(l.occupancy),
          genderPreference: l.genderPreference,
          messAvailable: Boolean(l.messAvailable),
          semesterFrom: l.semesterAvailability?.from || "",
          semesterTo: l.semesterAvailability?.to || "",
          amenities: (l.amenities || []).join(", "),
        });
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

  function handleChange(e) {
    const { name, type, checked, value } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  function handleFiles(e) {
    const picked = Array.from(e.target.files);
    const room = MAX_IMAGES - existingImages.length;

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
    setSubmitting(true);

    const data = new FormData();
    data.append("title", form.title);
    data.append("description", form.description);
    data.append("address", form.address);
    data.append("latitude", form.latitude);
    data.append("longitude", form.longitude);
    data.append("rent", form.rent);
    data.append("roomType", form.roomType);
    data.append("occupancy", form.occupancy);
    data.append("genderPreference", form.genderPreference);
    data.append("messAvailable", String(form.messAvailable));
    data.append("semesterFrom", form.semesterFrom);
    data.append("semesterTo", form.semesterTo);
    form.amenities
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean)
      .forEach((a) => data.append("amenities", a));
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

  if (loading) return <p>Loading listing</p>;

  return (
    <section className="mx-auto max-w-2xl">
      <p>
        <Link to="/host/listings" className="font-semibold text-brand underline">
          Back to my listings
        </Link>
      </p>
      <h1 className="mt-4 text-2xl font-bold text-brand">
        {isEdit ? "Edit listing" : "Add a listing"}
      </h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-card border border-ink/10 bg-white p-6">
        {error && (
          <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-red-900">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="title" className="font-semibold">Title</label>
          <input id="title" name="title" type="text" required minLength={5} maxLength={120} value={form.title} onChange={handleChange} className={inputClass} />
        </div>

        <div>
          <label htmlFor="description" className="font-semibold">Description</label>
          <textarea id="description" name="description" required minLength={20} maxLength={2000} rows={5} value={form.description} onChange={handleChange} className={inputClass} />
          <p className="mt-1 text-sm">At least 20 characters.</p>
        </div>

        <div>
          <label htmlFor="address" className="font-semibold">Address</label>
          <input id="address" name="address" type="text" required minLength={5} maxLength={300} value={form.address} onChange={handleChange} className={inputClass} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="latitude" className="font-semibold">Latitude</label>
            <input id="latitude" name="latitude" type="number" step="any" required min="-90" max="90" value={form.latitude} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label htmlFor="longitude" className="font-semibold">Longitude</label>
            <input id="longitude" name="longitude" type="number" step="any" required min="-180" max="180" value={form.longitude} onChange={handleChange} className={inputClass} />
          </div>
        </div>
        <p className="text-sm">
          In Google Maps, right-click the building and click the numbers shown. The first
          number is the latitude and the second is the longitude. A map picker will replace
          this later.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rent" className="font-semibold">Monthly rent (Rs.)</label>
            <input id="rent" name="rent" type="number" min="0" required value={form.rent} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label htmlFor="occupancy" className="font-semibold">Occupancy (people per room)</label>
            <input id="occupancy" name="occupancy" type="number" min="1" step="1" required value={form.occupancy} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="roomType" className="font-semibold">Room type</label>
            <select id="roomType" name="roomType" value={form.roomType} onChange={handleChange} className={inputClass}>
              <option value="single">Single room</option>
              <option value="shared">Shared room</option>
              <option value="flat">Flat</option>
            </select>
          </div>
          <div>
            <label htmlFor="genderPreference" className="font-semibold">Suitable for</label>
            <select id="genderPreference" name="genderPreference" value={form.genderPreference} onChange={handleChange} className={inputClass}>
              <option value="any">Open to all</option>
              <option value="male">Boys only</option>
              <option value="female">Girls only</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input id="messAvailable" name="messAvailable" type="checkbox" checked={form.messAvailable} onChange={handleChange} />
          <label htmlFor="messAvailable" className="font-semibold">Mess (food) available</label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="semesterFrom" className="font-semibold">Available from (YYYY-MM)</label>
            <input id="semesterFrom" name="semesterFrom" type="text" placeholder="2027-01" maxLength={20} value={form.semesterFrom} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label htmlFor="semesterTo" className="font-semibold">Available until (YYYY-MM)</label>
            <input id="semesterTo" name="semesterTo" type="text" placeholder="2027-06" maxLength={20} value={form.semesterTo} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        <div>
          <label htmlFor="amenities" className="font-semibold">Amenities</label>
          <input id="amenities" name="amenities" type="text" value={form.amenities} onChange={handleChange} className={inputClass} />
          <p className="mt-1 text-sm">Separate with commas, for example: wifi, laundry, study table.</p>
        </div>

        {existingImages.length > 0 && (
          <div>
            <p className="font-semibold">Current photos</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {existingImages.map((img, i) => (
                <li key={img.publicId}>
                  <img src={imageUrl(img.url, 200)} alt={`Current photo ${i + 1}`} className="h-16 w-24 rounded-md object-cover" />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <label htmlFor="images" className="font-semibold">
            {isEdit ? "Add more photos" : "Photos"}
          </label>
          <input id="images" name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFiles} className="mt-1 block w-full" />
          <p className="mt-1 text-sm">Up to {MAX_IMAGES} photos in total, JPG, PNG or WebP, 5 MB each.</p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand/90 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 disabled:opacity-60"
        >
          {submitting ? "Saving" : isEdit ? "Save changes" : "Create listing"}
        </button>
      </form>
    </section>
  );
}