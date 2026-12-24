import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import {
  getCachedAreas,
  getCachedCampuses,
  getCachedCities,
  setCachedAreas,
  setCachedCampuses,
  setCachedCities,
} from "../utils/campusCache";
import ListingCard from "../components/ListingCard";
import ListingCardSkeleton from "../components/ListingCardSkeleton";
import ListingsMap from "../components/ListingsMap";
import { FilterIcon, PinIcon, SearchIcon } from "../components/Icons";

const PAGE_SIZE = 24;
const NEARBY_FILTERS = ["q", "minRent", "maxRent", "roomType", "genderPreference", "messAvailable", "semester", "sort"];

function shortName(fullName) {
  return fullName.split(",").slice(0, 2).join(",").trim();
}

function buildApiParams(params, page = 1) {
  const apiParams = {
    latitude: params.lat,
    longitude: params.lng,
    maxDistanceKm: params.radius || 3,
    page,
    limit: PAGE_SIZE,
  };
  NEARBY_FILTERS.forEach((k) => {
    if (params[k]) apiParams[k] = params[k];
  });
  return apiParams;
}

export default function Listings() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");
  const placeName = searchParams.get("place") || "";
  const nearby = Boolean(lat && lng);

  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(NEARBY_FILTERS.map((k) => [k, searchParams.get(k) || ""])),
    radius: searchParams.get("radius") || "3",
  }));

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [placeQuery, setPlaceQuery] = useState(location.state?.prefillPlace || "");
  const [placeResults, setPlaceResults] = useState(null);
  const [placeLoading, setPlaceLoading] = useState(false);
  const [placeError, setPlaceError] = useState("");

  const [cities, setCities] = useState(() => getCachedCities());
  const [city, setCity] = useState("");
  const [areas, setAreas] = useState([]);
  const [areasLoading, setAreasLoading] = useState(false);
  const [area, setArea] = useState("");
  const [campuses, setCampuses] = useState([]);
  const [campusesLoading, setCampusesLoading] = useState(false);
  const [areaCenter, setAreaCenter] = useState(null);
  const [campusId, setCampusId] = useState("");
  const [campusError, setCampusError] = useState("");

  const [resultState, setResultState] = useState({
    queryKey: "",
    properties: [],
    total: 0,
    pages: 0,
    hasMore: false,
    error: "",
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [osmState, setOsmState] = useState({ queryKey: "", places: [], error: "" });
  const [osmTypeFilter, setOsmTypeFilter] = useState("all");
  const [showOsmPins, setShowOsmPins] = useState(true);

  const query = searchParams.toString();
  const campusOrigin = nearby
    ? { lat: Number(lat), lng: Number(lng), place: placeName || "selected campus" }
    : null;
  const loading = nearby && resultState.queryKey !== query;
  const result =
    nearby && resultState.queryKey === query
      ? resultState
      : { properties: [], total: 0, pages: 0, hasMore: false };
  const error = nearby && resultState.queryKey === query ? resultState.error : "";
  const osmPlaces = nearby && osmState.queryKey === query ? osmState.places : [];
  const osmError = nearby && osmState.queryKey === query ? osmState.error : "";

  useEffect(() => {
    const params = Object.fromEntries(new URLSearchParams(query));

    // Listings load only after a college or place has been chosen.
    if (!(params.lat && params.lng)) {
      return undefined;
    }

    let cancelled = false;

    const apiParams = buildApiParams(params);

    api
      .get("/listings/nearby", { params: apiParams })
      .then((res) => {
        if (cancelled) return;
        setResultState({
          queryKey: query,
          properties: res.data.properties,
          total: res.data.total ?? res.data.count ?? 0,
          pages: res.data.pages || 0,
          hasMore: Boolean(res.data.hasMore),
          error: "",
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setResultState({
            queryKey: query,
            properties: [],
            total: 0,
            pages: 0,
            hasMore: false,
            error: errorMessage(err),
          });
        }
      });

    api
      .get("/places/nearby-osm", {
        params: {
          latitude: params.lat,
          longitude: params.lng,
          radiusKm: params.radius || 3,
        },
      })
      .then((res) => {
        if (!cancelled) {
          setOsmState({
            queryKey: query,
            places: res.data.places || [],
            error: "",
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOsmState({
            queryKey: query,
            places: [],
            error: errorMessage(err),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  // City list for the first dropdown.
  useEffect(() => {
    let cancelled = false;
    api
      .get("/campuses/cities")
      .then((res) => {
        if (cancelled) return;
        const fresh = res.data.cities || [];
        if (fresh.length > 0) {
          setCities(fresh);
          setCachedCities(fresh);
        }
      })
      .catch((err) => {
        if (!cancelled && getCachedCities().length === 0) {
          setCampusError(errorMessage(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Area list for the second dropdown, loaded when a city is chosen.
  useEffect(() => {
    if (!city) {
      return undefined;
    }
    let cancelled = false;
    api
      .get("/campuses/areas", { params: { city } })
      .then((res) => {
        if (cancelled) return;
        const fresh = res.data.areas || [];
        if (fresh.length > 0) {
          setAreas(fresh);
          setCachedAreas(city, fresh);
        }
        setCampusError("");
      })
      .catch((err) => {
        if (!cancelled && getCachedAreas(city).length === 0) {
          setCampusError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setAreasLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [city]);

  // College list for the third dropdown, loaded when an area is chosen.
  useEffect(() => {
    if (!area) {
      return undefined;
    }
    let cancelled = false;
    api
      .get("/campuses", { params: { city, area } })
      .then((res) => {
        if (cancelled) return;
        const nextCampuses = res.data.campuses || [];
        const nextCenter = res.data.areaCenter || null;
        if (nextCampuses.length > 0 || nextCenter) {
          setCampuses(nextCampuses);
          setAreaCenter(nextCenter);
          setCachedCampuses(city, area, { campuses: nextCampuses, areaCenter: nextCenter });
        }
        setCampusError("");
      })
      .catch((err) => {
        const instant = getCachedCampuses(city, area);
        if (!cancelled && instant.campuses.length === 0 && !instant.areaCenter) {
          setCampusError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setCampusesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [city, area]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const params = Object.fromEntries(new URLSearchParams(query));
      const nextPage = Math.floor(result.properties.length / PAGE_SIZE) + 1;
      const res = await api.get("/listings/nearby", { params: buildApiParams(params, nextPage) });
      setResultState((prev) => {
        if (prev.queryKey !== query) return prev;
        const seen = new Set(prev.properties.map((p) => p._id));
        const fresh = res.data.properties.filter((p) => !seen.has(p._id));
        return { ...prev, properties: [...prev.properties, ...fresh], hasMore: Boolean(res.data.hasMore) };
      });
    } catch (err) {
      setResultState((prev) => (prev.queryKey === query ? { ...prev, error: errorMessage(err) } : prev));
    } finally {
      setLoadingMore(false);
    }
  }

  function handleCityChange(e) {
    const next = e.target.value;
    const instantAreas = next ? getCachedAreas(next) : [];
    setCity(next);
    setArea("");
    setAreas(instantAreas);
    setCampusId("");
    setCampuses([]);
    setAreaCenter(null);
    setCampusError("");
    setAreasLoading(Boolean(next) && instantAreas.length === 0);
  }

  function handleAreaChange(e) {
    const next = e.target.value;
    const instant = next ? getCachedCampuses(city, next) : { campuses: [], areaCenter: null };
    setArea(next);
    setCampusId("");
    setCampuses(instant.campuses);
    setAreaCenter(instant.areaCenter);
    setCampusError("");
    setCampusesLoading(Boolean(next) && instant.campuses.length === 0 && !instant.areaCenter);
  }

  function handleCampusChange(e) {
    const id = e.target.value;
    setCampusId(id);
    if (id === "__area__" && areaCenter) {
      choosePlace({
        name: city ? `${area}, ${city}` : area,
        latitude: areaCenter.latitude,
        longitude: areaCenter.longitude,
      });
      return;
    }
    const c = campuses.find((x) => x._id === id);
    if (c) {
      choosePlace({ name: c.name, latitude: c.latitude, longitude: c.longitude });
    }
  }

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function cleanRadius() {
    const r = Number(form.radius) || 3;
    return String(Math.min(20, Math.max(0.5, r)));
  }

  async function findPlaces(e) {
    e.preventDefault();
    setPlaceError("");
    setPlaceResults(null);
    if (placeQuery.trim().length < 2) {
      setPlaceError("Type at least 2 characters.");
      return;
    }
    setPlaceLoading(true);
    try {
      const res = await api.get("/places/search", { params: { q: placeQuery.trim() } });
      setPlaceResults(res.data.places);
    } catch (err) {
      setPlaceError(errorMessage(err));
    } finally {
      setPlaceLoading(false);
    }
  }

  function choosePlace(p) {
    const next = {};
    NEARBY_FILTERS.forEach((k) => {
      if (form[k]) next[k] = form[k];
    });
    next.lat = String(p.latitude);
    next.lng = String(p.longitude);
    next.place = shortName(p.name);
    next.radius = cleanRadius();
    setForm((f) => ({ ...f, radius: next.radius }));
    setPlaceResults(null);
    setSearchParams(next);
  }

  function applyFilterValues(nextForm) {
    if (!nearby) return;
    const next = {};
    NEARBY_FILTERS.forEach((k) => {
      if (nextForm[k]) next[k] = nextForm[k];
    });
    next.lat = lat;
    next.lng = lng;
    next.place = placeName;
    const r = Number(nextForm.radius) || 3;
    next.radius = String(Math.min(20, Math.max(0.5, r)));
    setSearchParams(next);
  }

  function handleSubmit(e) {
    e.preventDefault();
    applyFilterValues(form);
    setShowMobileFilters(false);
  }

  function toggleQuickChip(key, value) {
    const nextVal = form[key] === value ? "" : value;
    const nextForm = { ...form, [key]: nextVal };
    setForm(nextForm);
    applyFilterValues(nextForm);
  }

  function stopNearby() {
    setSearchParams({});
  }

  function handleClear() {
    const reset = { ...Object.fromEntries(NEARBY_FILTERS.map((k) => [k, ""])), radius: "3" };
    setForm(reset);
    setCity("");
    setAreas([]);
    setArea("");
    setCampuses([]);
    setAreaCenter(null);
    setCampusId("");
    setSearchParams({});
  }

  const girlsActive = form.genderPreference === "female";
  const messActive = form.messAvailable === "true";
  const under8kActive = form.maxRent === "8000";

  const osmCategories = Array.from(new Set(osmPlaces.map((p) => p.type)));
  const visibleOsmPlaces =
    osmTypeFilter === "all"
      ? osmPlaces
      : osmPlaces.filter((p) => p.type === osmTypeFilter);

  function handleMapClick(clickedLat, clickedLng) {
    choosePlace({
      name: `Selected map point (${clickedLat.toFixed(4)}, ${clickedLng.toFixed(4)})`,
      latitude: clickedLat,
      longitude: clickedLng,
    });
  }

  return (
    <section className="space-y-6 pb-12">
      <header>
        <h1 className="text-3xl font-bold text-ink">Browse student housing</h1>
        <p className="mt-1 text-sm text-muted">
          Pick a college or search any area across India, then narrow results with filters.
        </p>
      </header>

      <form
        onSubmit={findPlaces}
        aria-label="Search near a city, college or area"
        className="ui-card space-y-4 p-5"
      >
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="min-w-0 md:col-span-3">
            <label htmlFor="city" className="text-xs font-semibold uppercase tracking-wide text-muted">
              1. City
            </label>
            <select id="city" value={city} onChange={handleCityChange} className="ui-input">
              <option value="">Select a city</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 md:col-span-4">
            <label htmlFor="area" className="text-xs font-semibold uppercase tracking-wide text-muted">
              2. Area
            </label>
            <select
              id="area"
              value={area}
              onChange={handleAreaChange}
              disabled={!city || areasLoading}
              className="ui-input disabled:bg-surface disabled:text-muted"
            >
              <option value="">
                {!city
                  ? "Select a city first"
                  : areasLoading
                    ? "Loading all areas..."
                    : `Select an area (${areas.length})`}
              </option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 md:col-span-5">
            <label htmlFor="college" className="text-xs font-semibold uppercase tracking-wide text-muted">
              3. College
            </label>
            <select
              id="college"
              value={campusId}
              onChange={handleCampusChange}
              disabled={!area || campusesLoading}
              className="ui-input disabled:bg-surface disabled:text-muted"
            >
              <option value="">
                {!area
                  ? "Select an area first"
                  : campusesLoading
                    ? "Loading colleges..."
                    : `Select a college (${campuses.length})`}
              </option>
              {area && areaCenter && (
                <option value="__area__">Search all PGs in {area}</option>
              )}
              {campuses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-ink/10 pt-4">
          <label htmlFor="placeQuery" className="text-xs font-semibold uppercase tracking-wide text-muted">
            Or search any college, area, or city across India
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="placeQuery"
              type="search"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              placeholder="BIT Bangalore, IIT Bombay, Koramangala, Pune..."
              className="ui-input mt-0 min-w-0 flex-1"
            />
            <button type="submit" disabled={placeLoading} className="ui-btn-primary shrink-0">
              <SearchIcon className="h-4 w-4" />
              <span>{placeLoading ? "Searching" : "Find place"}</span>
            </button>
          </div>
        </div>

        {campusError && (
          <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {campusError}
          </p>
        )}

        <div aria-live="polite">
          {placeError && (
            <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {placeError}
            </p>
          )}
          {placeResults && placeResults.length === 0 && (
            <p className="text-sm text-muted">No place found. Try the full name of the college or area.</p>
          )}
          {placeResults && placeResults.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-ink">Choose the matching place</p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {placeResults.map((p, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => choosePlace(p)}
                      className="flex w-full items-center gap-2 rounded-btn border border-ink/15 bg-surface px-3.5 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:border-brand hover:bg-brand-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-dark"
                    >
                      <PinIcon className="h-4 w-4 shrink-0 text-brand" />
                      <span>{p.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </form>

      {nearby && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              aria-expanded={showMobileFilters}
              className="ui-btn-outline lg:hidden"
            >
              <FilterIcon className="h-4 w-4" />
              <span>{showMobileFilters ? "Hide filters" : "Filters"}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleQuickChip("genderPreference", "female")}
              aria-pressed={girlsActive}
              className={girlsActive ? "ui-chip-active" : "ui-chip"}
            >
              Girls only
            </button>
            <button
              type="button"
              onClick={() => toggleQuickChip("messAvailable", "true")}
              aria-pressed={messActive}
              className={messActive ? "ui-chip-active" : "ui-chip"}
            >
              Mess available
            </button>
            <button
              type="button"
              onClick={() => toggleQuickChip("maxRent", "8000")}
              aria-pressed={under8kActive}
              className={under8kActive ? "ui-chip-active" : "ui-chip"}
            >
              Under Rs. 8,000
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-ink">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
              <PinIcon className="h-3.5 w-3.5" />
              <span>
                Within {searchParams.get("radius") || 3} km of {placeName}
              </span>
            </span>
            <button
              type="button"
              onClick={stopNearby}
              className="text-xs font-semibold text-brand underline hover:text-brand-dark"
            >
              Reset place
            </button>
          </div>
        </div>
      )}

      {!nearby && (
        <div className="ui-card p-6 text-sm text-muted">
          Choose an area and college above, or search any place across India, to see listings and the interactive map.
        </div>
      )}

      {nearby && (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <aside
            className={`${
              showMobileFilters ? "block" : "hidden"
            } min-w-0 lg:col-span-3 lg:block`}
          >
            <form
              onSubmit={handleSubmit}
              aria-label="Filter listings"
              className="ui-card space-y-4 p-5 lg:sticky lg:top-24"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Filters</h2>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs font-semibold text-brand hover:text-brand-dark hover:underline"
                >
                  Clear all
                </button>
              </div>

              <div>
                <label htmlFor="q" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Name or address
                </label>
                <input
                  id="q"
                  name="q"
                  type="search"
                  value={form.q}
                  onChange={handleChange}
                  placeholder="PG name or street"
                  className="ui-input"
                />
              </div>

              <div>
                <label htmlFor="radius" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Distance (km)
                </label>
                <input
                  id="radius"
                  name="radius"
                  type="number"
                  min="0.5"
                  max="20"
                  step="0.5"
                  value={form.radius}
                  onChange={handleChange}
                  className="ui-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="minRent" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Min rent
                  </label>
                  <input
                    id="minRent"
                    name="minRent"
                    type="number"
                    min="0"
                    value={form.minRent}
                    onChange={handleChange}
                    className="ui-input"
                  />
                </div>
                <div>
                  <label htmlFor="maxRent" className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Max rent
                  </label>
                  <input
                    id="maxRent"
                    name="maxRent"
                    type="number"
                    min="0"
                    value={form.maxRent}
                    onChange={handleChange}
                    className="ui-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="roomType" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Room type
                </label>
                <select id="roomType" name="roomType" value={form.roomType} onChange={handleChange} className="ui-input">
                  <option value="">Any</option>
                  <option value="single">Single room</option>
                  <option value="shared">Shared room</option>
                  <option value="flat">Flat</option>
                </select>
              </div>

              <div>
                <label htmlFor="genderPreference" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Gender preference
                </label>
                <select id="genderPreference" name="genderPreference" value={form.genderPreference} onChange={handleChange} className="ui-input">
                  <option value="">Any</option>
                  <option value="male">Boys only</option>
                  <option value="female">Girls only</option>
                  <option value="any">Open to all</option>
                </select>
              </div>

              <div>
                <label htmlFor="messAvailable" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Mess
                </label>
                <select id="messAvailable" name="messAvailable" value={form.messAvailable} onChange={handleChange} className="ui-input">
                  <option value="">Any</option>
                  <option value="true">Mess available</option>
                  <option value="false">No mess</option>
                </select>
              </div>

              <div>
                <label htmlFor="semester" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Semester slot
                </label>
                <select id="semester" name="semester" value={form.semester} onChange={handleChange} className="ui-input">
                  <option value="">Any semester</option>
                  <option value="jul-dec">July to December</option>
                  <option value="jan-jun">January to June</option>
                </select>
              </div>

              <div>
                <label htmlFor="sort" className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Sort by
                </label>
                <select id="sort" name="sort" value={form.sort} onChange={handleChange} className="ui-input">
                  <option value="">Nearest first</option>
                  <option value="rent_asc">Rent: low to high</option>
                  <option value="rent_desc">Rent: high to low</option>
                  <option value="newest">Newest first</option>
                </select>
              </div>

              <button type="submit" className="ui-btn-primary w-full">
                Apply filters
              </button>
            </form>
          </aside>

          <div className="grid min-w-0 items-start gap-6 lg:col-span-9 xl:grid-cols-12">
            <div className="min-w-0 space-y-8 xl:col-span-7">
              <div className="space-y-4">
                <div aria-live="polite">
                  {loading && <span className="sr-only">Loading listings</span>}
                  {error && (
                    <p role="alert" className="rounded-btn border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {error}
                    </p>
                  )}
                  {!loading && !error && (
                    <p className="text-sm font-semibold text-ink">
                      {result.total === 0
                        ? "No UniStay listings match these filters."
                        : result.hasMore
                          ? `Showing ${result.properties.length} of ${result.total} verified UniStay listings`
                          : `${result.total} verified UniStay listing${result.total === 1 ? "" : "s"} found`}
                    </p>
                  )}
                </div>

                {loading && (
                  <ul className="grid gap-5 sm:grid-cols-2" aria-hidden="true">
                    {[1, 2, 3, 4].map((idx) => (
                      <li key={idx}>
                        <ListingCardSkeleton />
                      </li>
                    ))}
                  </ul>
                )}

                {!loading && !error && result.properties.length > 0 && (
                  <ul className="grid gap-5 sm:grid-cols-2">
                    {result.properties.map((p) => (
                      <li key={p._id} className="min-w-0">
                        <ListingCard listing={p} campusOrigin={campusOrigin} />
                      </li>
                    ))}
                  </ul>
                )}

                {!loading && !error && result.hasMore && (
                  <button type="button" onClick={loadMore} disabled={loadingMore} className="ui-btn-outline w-full">
                    {loadingMore ? "Loading" : "Load more listings"}
                  </button>
                )}
              </div>

              <section aria-label="Other places nearby from OpenStreetMap" className="ui-card space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-ink">
                    Other places nearby (OpenStreetMap) ({visibleOsmPlaces.length})
                  </h2>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    Unverified
                  </span>
                </div>
                <p className="text-xs text-muted">
                  OpenStreetMap entries are unverified and may be incomplete. Rent, gender rules, and availability are not shown.
                  {" "}Powered by{" "}
                  <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">
                    Geoapify
                  </a>
                  . Data © OpenStreetMap contributors.
                </p>

                {osmCategories.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOsmTypeFilter("all")}
                      className={osmTypeFilter === "all" ? "ui-chip-active" : "ui-chip"}
                    >
                      All ({osmPlaces.length})
                    </button>
                    {osmCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setOsmTypeFilter(cat)}
                        className={osmTypeFilter === cat ? "ui-chip-active" : "ui-chip"}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                {osmError && (
                  <p className="text-xs text-muted">{osmError}</p>
                )}

                {!osmError && visibleOsmPlaces.length === 0 && (
                  <p className="text-xs text-muted">No extra OpenStreetMap hostel, PG, or dormitory entries found in this radius.</p>
                )}

                {visibleOsmPlaces.length > 0 && (
                  <ul className="max-h-96 divide-y divide-ink/10 overflow-y-auto pr-1">
                    {visibleOsmPlaces.map((op) => (
                      <li key={op.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{op.name}</p>
                          <p className="text-xs text-muted">
                            {op.type} · {op.distanceKm} km straight-line
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 text-xs">
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${op.latitude},${op.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-muted underline hover:text-brand"
                          >
                            Directions
                          </a>
                          <a
                            href={op.osmUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-brand underline hover:text-brand-dark"
                          >
                            OpenStreetMap
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="min-w-0 space-y-3 xl:col-span-5 xl:sticky xl:top-24">
              {!loading && !error && (
                <div>
                  <ListingsMap
                    campus={{ lat: Number(lat), lng: Number(lng) }}
                    campusName={placeName}
                    radiusKm={Number(searchParams.get("radius")) || 3}
                    listings={result.properties}
                    osmPlaces={showOsmPins ? visibleOsmPlaces : []}
                    onSelectLocation={handleMapClick}
                  />
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={showOsmPins}
                        onChange={(e) => setShowOsmPins(e.target.checked)}
                      />
                      <span>Show OpenStreetMap pins (coral dots)</span>
                    </label>
                    <span>Blue pins = UniStay · Coral dots = OSM</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Click anywhere on the map to move the search area. Distances are straight-line.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}