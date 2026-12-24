import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../api/client";
import { formatRent, GENDER_LABELS, imageUrl, ROOM_TYPES } from "../utils/format";
import { ArrowRightIcon, PinIcon, RobotIcon } from "../components/Icons";

const STARTER_PROMPTS = [
  "Girls PG near BIT Bengaluru under 13000",
  "Single room with mess near Pune or Jayanagar",
  "What should students check before paying a PG deposit in India?",
  "What is the difference between a PG with mess and a shared flat?",
];

function shortName(fullName) {
  return String(fullName || "").split(",").slice(0, 2).join(",").trim();
}

function buildFilterTags(filters, place) {
  const tags = [];
  if (place?.name) tags.push(`Near ${shortName(place.name)}`);
  if (filters?.radius) tags.push(`Within ${filters.radius} km`);
  if (filters?.minRent) tags.push(`Min Rs. ${filters.minRent.toLocaleString("en-IN")}`);
  if (filters?.maxRent) tags.push(`Max Rs. ${filters.maxRent.toLocaleString("en-IN")}`);
  if (filters?.roomType) tags.push(ROOM_TYPES[filters.roomType] || filters.roomType);
  if (filters?.genderPreference) {
    tags.push(GENDER_LABELS[filters.genderPreference] || filters.genderPreference);
  }
  if (filters?.messAvailable === true) tags.push("Mess included");
  if (filters?.messAvailable === false) tags.push("No mess");
  return tags;
}

export default function Assistant() {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [historyLoading, setHistoryLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/assistant/history")
      .then((res) => {
        if (!cancelled) setMessages(res.data.messages || []);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  async function sendQuery(text) {
    const query = text.trim();
    if (query.length < 2) {
      setError("Please enter at least 2 characters.");
      return;
    }

    setError("");
    setLoading(true);
    setMessages((prev) => [...prev, { role: "user", text: query }]);
    setInput("");

    try {
      const res = await api.post("/assistant/query", { message: query });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          mode: res.data.mode || "chat",
          text: res.data.reply,
          filters: res.data.filters || {},
          place: res.data.place || null,
          properties: res.data.properties || [],
        },
      ]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleClearHistory() {
    setClearing(true);
    setError("");
    try {
      await api.delete("/assistant/history");
      setMessages([]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setClearing(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuery(input);
  }

  function openInBrowse(filters, place) {
    if (!place?.latitude || !place?.longitude) {
      navigate("/listings");
      return;
    }
    const params = new URLSearchParams();
    params.set("lat", String(place.latitude));
    params.set("lng", String(place.longitude));
    params.set("place", shortName(place.name));
    params.set("radius", String(place.radius || filters?.radius || 3));
    ["minRent", "maxRent", "roomType", "genderPreference", "messAvailable"].forEach((k) => {
      if (filters?.[k] !== undefined && filters?.[k] !== null && filters?.[k] !== "") {
        params.set(k, String(filters[k]));
      }
    });
    navigate(`/listings?${params.toString()}`);
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header className="ui-card flex flex-col gap-4 overflow-hidden border-brand/15 bg-gradient-to-b from-[#E6F4F1] to-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-card border border-brand/20 bg-white p-2 shadow-sm">
            <RobotIcon className="h-12 w-12" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
              Gemini AI Assistant
            </p>
            <h1 className="mt-0.5 text-2xl font-bold text-ink sm:text-3xl">
              UniStay Housing Assistant
            </h1>
            <p className="mt-1 text-sm text-ink/80">
              Search verified listings across India or ask general questions about PGs, deposits, and student life. Your chat history is saved automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {messages.length > 0 && (
            <button
              type="button"
              disabled={clearing || loading}
              onClick={handleClearHistory}
              className="ui-btn-danger px-3.5 py-2"
            >
              {clearing ? "Clearing" : "Clear chat"}
            </button>
          )}
          <Link to="/listings" className="ui-btn-outline shrink-0">
            Back to Browse
          </Link>
        </div>
      </header>

      <div className="ui-card flex min-h-[26rem] flex-col overflow-hidden">
        <div className="flex-1 space-y-5 p-6">
          {historyLoading ? (
            <p className="text-sm text-ink/75">Loading conversation history</p>
          ) : messages.length === 0 ? (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-ink">
                Try a housing search anywhere in India, or ask a general student housing question:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => sendQuery(prompt)}
                    className="rounded-btn border border-brand/20 bg-brand-soft/60 p-3.5 text-left text-sm font-semibold text-ink transition-colors hover:border-brand hover:bg-brand-soft focus:outline-none focus:ring-2 focus:ring-brand-dark"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {messages.map((msg, idx) =>
            msg.role === "user" ? (
              <div key={msg._id || idx} className="flex justify-end">
                <div className="max-w-[80%] rounded-card bg-brand px-4 py-3 text-sm font-medium text-white shadow-sm">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg._id || idx} className="flex items-start gap-3">
                <div className="mt-0.5 hidden h-10 w-10 shrink-0 items-center justify-center rounded-btn border border-ink/10 bg-brand-soft p-1 sm:flex">
                  <RobotIcon className="h-8 w-8" />
                </div>

                <div className="flex-1 space-y-3 rounded-card border border-ink/10 bg-surface p-4 sm:p-5">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                    {msg.text}
                  </p>

                  {buildFilterTags(msg.filters, msg.place).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {buildFilterTags(msg.filters, msg.place).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-brand/20 bg-white px-2.5 py-1 text-xs font-semibold text-brand-dark"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.properties?.length > 0 && (
                    <ul className="grid gap-3 pt-1 sm:grid-cols-2">
                      {msg.properties.map((p) => (
                        <li
                          key={p._id}
                          className="overflow-hidden rounded-md border border-ink/10 bg-white shadow-sm transition-shadow hover:shadow-md"
                        >
                          {p.images?.[0] && (
                            <img
                              src={imageUrl(p.images[0].url, 400)}
                              alt={`Photo of ${p.title}`}
                              className="h-28 w-full object-cover"
                            />
                          )}
                          <div className="space-y-1 p-3">
                            <Link
                              to={`/listings/${p._id}`}
                              className="block font-heading text-sm font-bold text-brand-dark hover:underline"
                            >
                              {p.title}
                            </Link>
                            <p className="text-xs font-semibold text-ink">
                              {formatRent(p.rent)}
                            </p>
                            <p className="line-clamp-1 text-xs text-ink/75">
                              {p.address}
                            </p>
                            {typeof p.distanceKm === "number" && (
                              <p className="flex items-center gap-1 text-xs text-ink/75">
                                <PinIcon className="h-3.5 w-3.5 text-brand" />
                                <span>{p.distanceKm} km (straight line)</span>
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {msg.place && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => openInBrowse(msg.filters, msg.place)}
                        className="ui-btn-outline"
                      >
                        <span>Open results on map &amp; browse</span>
                        <ArrowRightIcon className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {loading && (
            <div className="flex items-center gap-3 text-sm text-ink/75">
              <RobotIcon className="h-7 w-7" />
              <span>Thinking...</span>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3.5 text-sm text-red-900">
              {error}
            </p>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 border-t border-ink/10 bg-white p-4 sm:flex-row"
        >
          <label htmlFor="assistant-page-input" className="sr-only">
            Ask UniStay AI Housing Assistant
          </label>
          <input
            id="assistant-page-input"
            type="text"
            minLength={2}
            maxLength={500}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for a PG near any college/city in India, or ask a general question..."
            className="ui-input mt-0 flex-1"
          />
          <button type="submit" disabled={loading} className="ui-btn-primary px-6">
            {loading ? "Sending" : "Ask Assistant"}
          </button>
        </form>
      </div>
    </section>
  );
}
