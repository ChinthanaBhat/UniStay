import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import useAuth from "../hooks/useAuth";
import {
  getCachedAreas,
  getCachedCampuses,
  getCachedCities,
  setCachedAreas,
  setCachedCampuses,
  setCachedCities,
} from "../utils/campusCache";
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckIcon,
  PinIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "../components/Icons";

const WORKFLOW_STEPS = [
  {
    id: "search",
    step: "01",
    title: "Search near any campus",
    description:
      "Pick a featured Bengaluru college or search any college, locality, or city across India with straight-line radius control on the interactive map.",
  },
  {
    id: "filter",
    step: "02",
    title: "Compare verified stays",
    description:
      "Filter by rent, room type, gender preference, mess availability, and semester slots, save favourites to your wishlist, and read student reviews.",
  },
  {
    id: "connect",
    step: "03",
    title: "Inquire or find roommates",
    description:
      "Send direct booking inquiries to verified hosts, track replies in one place, or match with verified students in Roommate Finder.",
  },
];

const MODULE_CARDS = [
  {
    id: "student",
    title: "For students",
    roleLabel: "student",
    allowedRoles: ["student", "admin"],
    target: "/listings",
    buttonLabel: "Open student search",
    registerTo: "/register?role=student",
    registerLabel: "Register as student",
    delayClass: "ui-delay-1",
    icon: PinIcon,
    points: [
      "Register with your college email address.",
      "Search PGs, hostels, and flats near any campus in India.",
      "Filter by rent, room type, gender preference, and mess.",
    ],
  },
  {
    id: "host",
    title: "For property hosts",
    roleLabel: "host",
    allowedRoles: ["host"],
    target: "/host/listings",
    buttonLabel: "Open host workspace",
    registerTo: "/register?role=host",
    registerLabel: "Register as host",
    delayClass: "ui-delay-2",
    icon: BuildingIcon,
    points: [
      "Publish listings with up to 8 photos and exact coordinates.",
      "Upload an ID image for manual admin verification.",
      "Reply to student booking inquiries in your inbox.",
    ],
  },
  {
    id: "admin",
    title: "Admin moderation",
    roleLabel: "admin",
    allowedRoles: ["admin"],
    target: "/admin",
    buttonLabel: "Open admin dashboard",
    registerTo: null,
    registerLabel: null,
    delayClass: "ui-delay-3",
    icon: ShieldCheckIcon,
    points: [
      "Review new and edited listings before they go live.",
      "Verify host accounts manually with ID preview.",
      "Monitor platform totals and manage user accounts.",
    ],
  },
];

function dashboardLinkFor(role) {
  if (role === "admin") return { to: "/admin", label: "Go to admin dashboard" };
  if (role === "host") return { to: "/host/listings", label: "Go to my listings" };
  return { to: "/listings", label: "Browse listings" };
}

function WorkflowVisual({ stepId }) {
  if (stepId === "search") {
    return (
      <div
        key="search"
        aria-hidden="true"
        className="ui-scale-in relative flex h-52 items-center justify-center overflow-hidden rounded-btn border border-brand/15 bg-gradient-to-br from-[#E6F4F1] via-white to-[#FAF7F2] p-4"
      >
        <div className="absolute h-40 w-40 rounded-full border border-brand/25 ui-radar-ring" />
        <div className="absolute h-40 w-40 rounded-full border border-brand/20 ui-radar-ring-delay" />
        <div className="absolute h-28 w-28 rounded-full border border-dashed border-brand/25" />

        <div className="relative z-10 flex flex-col items-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-md">
            <PinIcon className="h-5 w-5" />
          </span>
          <span className="mt-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-ink shadow-sm">
            Selected Campus
          </span>
        </div>

        <div className="ui-pin-drop ui-delay-1 absolute left-5 top-5 flex items-center gap-1.5 rounded-full border border-brand/20 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm">
          <span className="h-2 w-2 rounded-full bg-brand" />
          <span>Single PG · 1 km</span>
        </div>

        <div className="ui-pin-drop ui-delay-2 absolute right-4 top-8 flex items-center gap-1.5 rounded-full border border-accent/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm">
          <span className="h-2 w-2 rounded-full bg-accent" />
          <span>Hostel + Mess</span>
        </div>

        <div className="ui-pin-drop ui-delay-3 absolute bottom-4 right-7 flex items-center gap-1.5 rounded-full border border-brand/20 bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-dark shadow-sm">
          <span className="h-2 w-2 rounded-full bg-verified" />
          <span>Shared Flat · 3 km</span>
        </div>
      </div>
    );
  }

  if (stepId === "filter") {
    return (
      <div
        key="filter"
        aria-hidden="true"
        className="ui-scale-in flex h-52 flex-col justify-between rounded-btn border border-brand/15 bg-gradient-to-br from-white to-[#FAF7F2] p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-verified">
            <CheckIcon className="h-3 w-3" />
            <span>Verified Host Check</span>
          </span>
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand-dark">
            Rule-based Scoring
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs font-semibold text-ink">
              <span>Trust Score</span>
              <span className="text-brand-dark">Verification + Reviews + Completeness</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-soft">
              <div className="ui-bar-grow h-full w-[88%] rounded-full bg-brand" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-ink">
              <span>Preference Match</span>
              <span className="text-ink/75">Budget + Distance + Mess</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-accent/15">
              <div className="ui-bar-grow ui-delay-1 h-full w-[82%] rounded-full bg-accent" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-brand-dark">
          <span className="ui-fade-up ui-delay-1 rounded-full bg-brand-soft px-2.5 py-0.5">Budget Fit</span>
          <span className="ui-fade-up ui-delay-2 rounded-full bg-brand-soft px-2.5 py-0.5">Road ETA</span>
          <span className="ui-fade-up ui-delay-3 rounded-full bg-brand-soft px-2.5 py-0.5">Semester Slot</span>
        </div>
      </div>
    );
  }

  return (
    <div
      key="connect"
      aria-hidden="true"
      className="ui-scale-in flex h-52 flex-col justify-center gap-3 rounded-btn border border-brand/15 bg-gradient-to-br from-[#FAF7F2] to-[#E6F4F1]/60 p-4"
    >
      <div className="ui-slide-in-right rounded-btn border border-ink/10 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-ink">Booking Inquiry</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-verified">
            <span className="h-2 w-2 rounded-full bg-verified" />
            <span>Direct Host Reply</span>
          </span>
        </div>
        <p className="mt-1 text-xs text-muted">
          Send expected move-in date and track host responses inside My Inquiries.
        </p>
      </div>

      <div className="ui-slide-in-right ui-delay-2 rounded-btn border border-brand/20 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-ink">Roommate Finder</span>
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-dark">
            College Verified
          </span>
        </div>
        <p className="mt-1 text-xs text-muted">
          Filter peers by college, budget, mess, and study/sleep habits.
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [cities, setCities] = useState(() => getCachedCities());
  const [city, setCity] = useState("");
  const [areas, setAreas] = useState([]);
  const [areasLoading, setAreasLoading] = useState(false);
  const [area, setArea] = useState("");
  const [campuses, setCampuses] = useState([]);
  const [campusesLoading, setCampusesLoading] = useState(false);
  const [areaCenter, setAreaCenter] = useState(null);
  const [campusId, setCampusId] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");
  const [activeStep, setActiveStep] = useState(0);
  const [workflowPaused, setWorkflowPaused] = useState(false);
  const [roleNotice, setRoleNotice] = useState(null);

  const primaryAction = user ? dashboardLinkFor(user.role) : null;

  useEffect(() => {
    if (workflowPaused) return undefined;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [workflowPaused]);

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
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!city) return undefined;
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
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setAreasLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [city]);

  useEffect(() => {
    if (!area) return undefined;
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
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setCampusesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [city, area]);

  function selectCityValue(next) {
    const instantAreas = next ? getCachedAreas(next) : [];
    setCity(next);
    setArea("");
    setAreas(instantAreas);
    setCampusId("");
    setCampuses([]);
    setAreaCenter(null);
    setAreasLoading(Boolean(next) && instantAreas.length === 0);
  }

  function handleCityChange(e) {
    selectCityValue(e.target.value);
  }

  function handleAreaChange(e) {
    const next = e.target.value;
    const instant = next ? getCachedCampuses(city, next) : { campuses: [], areaCenter: null };
    setArea(next);
    setCampusId("");
    setCampuses(instant.campuses);
    setAreaCenter(instant.areaCenter);
    setCampusesLoading(Boolean(next) && instant.campuses.length === 0 && !instant.areaCenter);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const chosenCampus = campuses.find((c) => c._id === campusId);

    let dest = "/listings";
    let state;
    if (chosenCampus) {
      const params = new URLSearchParams({
        lat: String(chosenCampus.latitude),
        lng: String(chosenCampus.longitude),
        place: chosenCampus.name,
        radius: "3",
      });
      dest = `/listings?${params.toString()}`;
    } else if (areaCenter && area) {
      const params = new URLSearchParams({
        lat: String(areaCenter.latitude),
        lng: String(areaCenter.longitude),
        place: city ? `${area}, ${city}` : area,
        radius: "3",
      });
      dest = `/listings?${params.toString()}`;
    } else if (placeQuery.trim()) {
      state = { prefillPlace: placeQuery.trim() };
    } else if (area || city) {
      state = { prefillPlace: [area, city].filter(Boolean).join(", ") };
    }

    navigate(dest, { state });
  }

  function handleModuleClick(card) {
    setRoleNotice(null);
    if (!user) {
      navigate("/login", {
        state: { from: card.target, roleHint: card.roleLabel },
      });
      return;
    }

    if (card.allowedRoles.includes(user.role)) {
      navigate(card.target);
      return;
    }

    setRoleNotice({
      cardId: card.id,
      message: `Signed in as ${user.role}. Switch to a ${card.roleLabel} account to open this module.`,
      target: card.target,
      roleHint: card.roleLabel,
    });
  }

  async function handleSwitchAccount(target, roleHint) {
    await logout();
    navigate("/login", { state: { from: target, roleHint } });
  }

  const currentWorkflow = WORKFLOW_STEPS[activeStep];

  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-card border border-brand/15 bg-gradient-to-b from-[#E6F4F1] to-white p-6 shadow-sm sm:p-10">
        <div
          aria-hidden="true"
          className="ui-float-slow pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-brand/10"
        />
        <div
          aria-hidden="true"
          className="ui-float-reverse pointer-events-none absolute -bottom-10 left-10 h-32 w-32 rounded-full bg-accent/15"
        />
        <div
          aria-hidden="true"
          className="ui-radar-ring pointer-events-none absolute left-1/2 top-16 h-56 w-56 -translate-x-1/2 rounded-full border border-brand/15"
        />
        <div
          aria-hidden="true"
          className="ui-radar-ring-delay pointer-events-none absolute left-1/2 top-16 h-56 w-56 -translate-x-1/2 rounded-full border border-brand/10"
        />

        <div
          aria-hidden="true"
          className="ui-float-slow pointer-events-none absolute left-6 top-8 hidden items-center gap-1.5 rounded-full border border-brand/15 bg-white/90 px-3 py-1.5 text-xs font-semibold text-brand-dark shadow-sm lg:flex"
        >
          <ShieldCheckIcon className="h-3.5 w-3.5 text-verified" />
          <span>Verified Host Badges</span>
        </div>
        <div
          aria-hidden="true"
          className="ui-float-reverse pointer-events-none absolute right-6 top-10 hidden items-center gap-1.5 rounded-full border border-accent/25 bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm lg:flex"
        >
          <PinIcon className="h-3.5 w-3.5 text-accent" />
          <span>Interactive Radius Map</span>
        </div>

        <div className="relative mx-auto max-w-3xl text-center">
          <p className="ui-fade-up inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-3.5 py-1 text-xs font-semibold text-brand-dark shadow-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="ui-ping-soft absolute inline-flex h-full w-full rounded-full bg-accent" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
            </span>
            <span>Campus Housing Marketplace</span>
          </p>
          <h1 className="ui-fade-up ui-delay-1 mt-4 text-3xl font-bold leading-tight text-ink sm:text-5xl">
            Find trusted student housing near your college
          </h1>
          <p className="ui-fade-up ui-delay-2 mx-auto mt-3 max-w-2xl text-base text-muted">
            Search verified PGs, hostels, and flats by distance, rent, gender preference, and mess availability.
          </p>
        </div>

        <div className="ui-scale-in ui-delay-2 relative mt-8 grid items-stretch gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleSearchSubmit}
            aria-label="Search housing near a campus"
            className="ui-card grid min-w-0 gap-4 p-5 transition-shadow duration-200 hover:shadow-md sm:grid-cols-3 lg:col-span-8"
          >
            <div className="min-w-0">
              <label htmlFor="home-city" className="text-xs font-semibold uppercase tracking-wide text-muted">
                1. City
              </label>
              <select
                id="home-city"
                value={city}
                onChange={handleCityChange}
                className="ui-input"
              >
                <option value="">Select city</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label htmlFor="home-area" className="text-xs font-semibold uppercase tracking-wide text-muted">
                2. Area
              </label>
              <select
                id="home-area"
                value={area}
                onChange={handleAreaChange}
                disabled={!city || areasLoading}
                className="ui-input disabled:bg-surface disabled:text-muted"
              >
                <option value="">
                  {!city
                    ? "Select city first"
                    : areasLoading
                      ? "Loading areas..."
                      : `Select area (${areas.length})`}
                </option>
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label htmlFor="home-college" className="text-xs font-semibold uppercase tracking-wide text-muted">
                3. College
              </label>
              <select
                id="home-college"
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
                disabled={!area || campusesLoading}
                className="ui-input disabled:bg-surface disabled:text-muted"
              >
                <option value="">
                  {!area
                    ? "Select area first"
                    : campusesLoading
                      ? "Loading colleges..."
                      : campuses.length === 0
                        ? "All PGs in this area"
                        : `Select college (${campuses.length})`}
                </option>
                {campuses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 sm:col-span-3">
              <label htmlFor="home-place" className="text-xs font-semibold uppercase tracking-wide text-muted">
                Or search any college, area, or city across India
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="home-place"
                  type="search"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="For example: BIT Bangalore, IIT Bombay, or Pune"
                  className="ui-input mt-0 min-w-0 flex-1"
                />
                <button type="submit" className="ui-btn-primary group shrink-0 px-5">
                  <SearchIcon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                  <span>Find place</span>
                </button>
              </div>
              {cities.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-muted">Quick cities:</span>
                  {cities.slice(0, 6).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => selectCityValue(c)}
                      className={city === c ? "ui-chip-active" : "ui-chip"}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>

          <aside className="ui-card flex min-w-0 flex-col justify-center gap-3 p-5 transition-shadow duration-200 hover:shadow-md lg:col-span-4">
            {user ? (
              <>
                <p className="text-sm font-semibold text-ink">
                  Signed in as {user.name}
                </p>
                <Link to={primaryAction.to} className="ui-btn-primary group w-full justify-between">
                  <span>{primaryAction.label}</span>
                  <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-ink">
                  Sign in to browse listings or list your property
                </p>
                <div className="flex flex-wrap gap-2.5 sm:flex-nowrap">
                  <Link to="/login" className="ui-btn-primary flex-1">
                    Log in
                  </Link>
                  <Link to="/register" className="ui-btn-outline flex-1">
                    Register
                  </Link>
                </div>
              </>
            )}
          </aside>
        </div>

        <div
          onMouseEnter={() => setWorkflowPaused(true)}
          onMouseLeave={() => setWorkflowPaused(false)}
          className="ui-fade-up ui-delay-3 relative mt-6 grid items-center gap-5 rounded-card border border-brand/15 bg-white/95 p-4 sm:p-6 lg:grid-cols-12"
        >
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                How UniStay works
              </p>
              <button
                type="button"
                onClick={() => setWorkflowPaused((p) => !p)}
                className="text-xs font-semibold text-muted hover:text-brand-dark focus:outline-none focus:underline"
              >
                {workflowPaused ? "Resume preview" : "Pause preview"}
              </button>
            </div>

            <div className="grid gap-2.5" role="tablist" aria-label="How UniStay works">
              {WORKFLOW_STEPS.map((item, idx) => {
                const isActive = activeStep === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveStep(idx);
                      setWorkflowPaused(true);
                    }}
                    className={`relative overflow-hidden rounded-btn border p-3.5 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-dark ${
                      isActive
                        ? "border-brand bg-brand-soft/60 shadow-sm"
                        : "border-ink/10 bg-white hover:border-brand/35 hover:bg-surface"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isActive
                            ? "bg-brand text-white"
                            : "bg-brand-soft text-brand-dark"
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="font-heading text-sm font-bold text-ink">
                        {item.title}
                      </span>
                    </div>
                    {isActive && (
                      <p className="ui-fade-up mt-2 pl-8 text-xs leading-relaxed text-muted">
                        {item.description}
                      </p>
                    )}
                    {isActive && !workflowPaused && (
                      <span
                        key={`${item.id}-${activeStep}`}
                        aria-hidden="true"
                        className="ui-step-progress absolute bottom-0 left-0 h-0.5 w-full bg-brand"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <WorkflowVisual stepId={currentWorkflow.id} />
          </div>
        </div>
      </section>

      <section aria-label="Platform modules" className="space-y-4">
        <div className="ui-fade-up">
          <h2 className="text-2xl font-bold text-ink">Explore by role</h2>
          <p className="mt-1 text-sm text-muted">
            Dedicated portals for students, property hosts, and administrators.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {MODULE_CARDS.map((card) => {
            const Icon = card.icon;
            const showNotice = roleNotice?.cardId === card.id;

            return (
              <article
                key={card.id}
                className={`ui-card-interactive ui-fade-up group relative flex flex-col overflow-hidden p-6 ${card.delayClass}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-brand transition-transform duration-300 ease-out group-hover:scale-x-100"
                />

                <div className="inline-flex h-11 w-11 items-center justify-center rounded-btn bg-brand-soft text-brand transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-ink">{card.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-muted">
                  {card.points.map((point) => (
                    <li key={point} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto space-y-2.5 pt-6">
                  <button
                    type="button"
                    onClick={() => handleModuleClick(card)}
                    className="ui-btn-primary group/btn w-full justify-between"
                  >
                    <span>{card.buttonLabel}</span>
                    <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                  </button>

                  {!user && card.registerTo && (
                    <Link
                      to={card.registerTo}
                      className="block text-center text-xs font-semibold text-brand transition-colors hover:text-brand-dark hover:underline"
                    >
                      {card.registerLabel}
                    </Link>
                  )}

                  {showNotice && (
                    <div
                      role="status"
                      className="ui-fade-up rounded-btn border border-brand/20 bg-brand-soft/60 p-3 text-xs text-ink"
                    >
                      <p>{roleNotice.message}</p>
                      <button
                        type="button"
                        onClick={() =>
                          handleSwitchAccount(roleNotice.target, roleNotice.roleHint)
                        }
                        className="mt-2 font-semibold text-brand-dark underline"
                      >
                        Log out and switch account
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
