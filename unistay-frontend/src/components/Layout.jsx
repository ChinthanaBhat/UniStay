import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import api from "../api/client";
import useAuth from "../hooks/useAuth";
import { BrandMark, CloseIcon, MenuIcon, UserIcon } from "./Icons";
import AssistantDock from "./AssistantDock";
import CompareBar from "./CompareBar";
import VerifyBanner from "./VerifyBanner";
import WakeNotice from "./WakeNotice";

const linkClass = ({ isActive }) =>
  `whitespace-nowrap rounded-btn px-2.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-dark ${
    isActive
      ? "bg-brand-soft text-brand-dark"
      : "text-ink hover:bg-brand-soft/60 hover:text-brand-dark"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `flex items-center justify-between rounded-btn px-3 py-2.5 text-sm font-semibold transition-colors ${
    isActive
      ? "bg-brand-soft text-brand-dark"
      : "text-ink hover:bg-brand-soft/60 hover:text-brand-dark"
  }`;

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="ml-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [counts, setCounts] = useState({ inquiries: 0, roommates: 0, hostInbox: 0 });

  useEffect(() => {
    if (!user || (user.role !== "student" && user.role !== "host")) {
      return undefined;
    }

    let cancelled = false;
    function fetchCounts() {
      if (typeof document !== "undefined" && document.hidden) return;
      if (user.role === "student") {
        Promise.all([
          api.get("/inquiries/mine").catch(() => null),
          api.get("/roommates/requests").catch(() => null),
        ]).then(([inqRes, rmRes]) => {
          if (cancelled) return;
          const repliedCount = (inqRes?.data?.inquiries || []).filter((i) => {
            if (i.status !== "responded" && i.status !== "closed") return false;
            if (!i.studentSeenAt) return true;
            const replyTime = new Date(i.respondedAt || i.updatedAt).getTime();
            return replyTime > new Date(i.studentSeenAt).getTime();
          }).length;
          const pendingReqCount = (rmRes?.data?.incoming || []).filter(
            (r) => r.status === "pending"
          ).length;
          setCounts({ inquiries: repliedCount, roommates: pendingReqCount, hostInbox: 0 });
        });
      } else if (user.role === "host") {
        api
          .get("/inquiries/host")
          .then((res) => {
            if (cancelled) return;
            const pendingCount = (res?.data?.inquiries || []).filter(
              (i) => i.status === "pending"
            ).length;
            setCounts({ inquiries: 0, roommates: 0, hostInbox: pendingCount });
          })
          .catch(() => null);
      }
    }

    fetchCounts();
    const id = setInterval(fetchCounts, 30000);
    window.addEventListener("unistay:refresh-counts", fetchCounts);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener("unistay:refresh-counts", fetchCounts);
    };
  }, [user]);

  const activeCounts = user ? counts : { inquiries: 0, roommates: 0, hostInbox: 0 };

  async function handleLogout() {
    setMobileOpen(false);
    await logout();
    navigate("/");
  }

  const closeMobile = () => setMobileOpen(false);
  const canBrowse = user && (user.role === "student" || user.role === "admin");
  const showPublicBrowse = !user || canBrowse;

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-surface text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-btn focus:bg-white focus:px-3 focus:py-2 focus:text-ink focus:shadow"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-ink/10 bg-white/95 backdrop-blur">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
        >
          <Link
            to="/"
            onClick={closeMobile}
            className="flex shrink-0 items-center gap-2.5 rounded-btn py-1 pr-1 font-heading text-xl font-bold text-brand focus:outline-none focus:ring-2 focus:ring-brand-dark"
          >
            <BrandMark className="h-8 w-8" />
            <span>UniStay</span>
          </Link>

          <div className="hidden items-center justify-end gap-1 md:flex lg:gap-1.5">
            <NavLink to="/" end className={linkClass}>
              Home
            </NavLink>

            {showPublicBrowse && (
              <NavLink to="/listings" className={linkClass}>
                Browse
              </NavLink>
            )}

            {canBrowse && (
              <>
                <NavLink to="/wishlist" className={linkClass}>
                  Wishlist
                </NavLink>
                <NavLink to="/inquiries" className={linkClass}>
                  <span>Inquiries</span>
                  <CountBadge count={activeCounts.inquiries} />
                </NavLink>
                <NavLink to="/roommates" className={linkClass}>
                  <span>Roommates</span>
                  <CountBadge count={activeCounts.roommates} />
                </NavLink>
                {user?.role === "student" && (
                  <NavLink to="/visits" className={linkClass}>
                    Visits
                  </NavLink>
                )}
                <NavLink to="/assistant" className={linkClass}>
                  Assistant
                </NavLink>
              </>
            )}

            {user ? (
              <>
                {user.role === "host" && (
                  <>
                    <NavLink to="/host/listings" className={linkClass}>
                      My listings
                    </NavLink>
                    <NavLink to="/host/inquiries" className={linkClass}>
                      <span>Inbox</span>
                      <CountBadge count={activeCounts.hostInbox} />
                    </NavLink>
                    <NavLink to="/visits" className={linkClass}>
                      Visits
                    </NavLink>
                    <NavLink to="/host/analytics" className={linkClass}>
                      Analytics
                    </NavLink>
                  </>
                )}
                {user.role === "admin" && (
                  <NavLink to="/admin" className={linkClass}>
                    Admin
                  </NavLink>
                )}
                <Link
                  to="/account"
                  title={`${user.name} (${user.role}) - Account & preferences`}
                  className="ml-1 inline-flex max-w-[170px] items-center gap-1.5 truncate rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark transition-colors hover:bg-brand-soft/80"
                >
                  <UserIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ui-btn-outline ml-1 whitespace-nowrap px-3 py-1.5"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  className="ui-btn-primary ml-1 whitespace-nowrap px-4 py-2"
                >
                  Create account
                </NavLink>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex items-center justify-center rounded-btn border border-ink/15 p-2 text-ink hover:bg-brand-soft/60 focus:outline-none focus:ring-2 focus:ring-brand-dark md:hidden"
          >
            {mobileOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </nav>

        {mobileOpen && (
          <div className="border-t border-ink/10 bg-white px-4 py-3 md:hidden">
            <div className="space-y-1">
              <NavLink to="/" end onClick={closeMobile} className={mobileLinkClass}>
                <span>Home</span>
              </NavLink>
              {showPublicBrowse && (
                <NavLink to="/listings" onClick={closeMobile} className={mobileLinkClass}>
                  <span>Browse listings</span>
                </NavLink>
              )}
              {canBrowse && (
                <>
                  <NavLink to="/wishlist" onClick={closeMobile} className={mobileLinkClass}>
                    <span>Wishlist</span>
                  </NavLink>
                  <NavLink to="/inquiries" onClick={closeMobile} className={mobileLinkClass}>
                    <span>Inquiries</span>
                    <CountBadge count={activeCounts.inquiries} />
                  </NavLink>
                  <NavLink to="/roommates" onClick={closeMobile} className={mobileLinkClass}>
                    <span>Roommates</span>
                    <CountBadge count={activeCounts.roommates} />
                  </NavLink>
                  {user?.role === "student" && (
                    <NavLink to="/visits" onClick={closeMobile} className={mobileLinkClass}>
                      <span>Visits</span>
                    </NavLink>
                  )}
                  <NavLink to="/assistant" onClick={closeMobile} className={mobileLinkClass}>
                    <span>AI Assistant</span>
                  </NavLink>
                </>
              )}
              {user?.role === "host" && (
                <>
                  <NavLink to="/host/listings" onClick={closeMobile} className={mobileLinkClass}>
                    <span>My listings</span>
                  </NavLink>
                  <NavLink to="/host/inquiries" onClick={closeMobile} className={mobileLinkClass}>
                    <span>Inbox</span>
                    <CountBadge count={activeCounts.hostInbox} />
                  </NavLink>
                  <NavLink to="/visits" onClick={closeMobile} className={mobileLinkClass}>
                    <span>Visits</span>
                  </NavLink>
                  <NavLink to="/host/analytics" onClick={closeMobile} className={mobileLinkClass}>
                    <span>Analytics</span>
                  </NavLink>
                </>
              )}
              {user?.role === "admin" && (
                <NavLink to="/admin" onClick={closeMobile} className={mobileLinkClass}>
                  <span>Admin dashboard</span>
                </NavLink>
              )}
              {user ? (
                <div className="mt-2 space-y-2 border-t border-ink/10 pt-2">
                  <NavLink to="/account" onClick={closeMobile} className={mobileLinkClass}>
                    <span className="flex items-center gap-2">
                      <UserIcon className="h-4 w-4 text-brand" />
                      <span>Account ({user.name})</span>
                    </span>
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="ui-btn-outline w-full py-2 text-sm"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-ink/10 pt-3">
                  <Link to="/login" onClick={closeMobile} className="ui-btn-outline text-center">
                    Log in
                  </Link>
                  <Link to="/register" onClick={closeMobile} className="ui-btn-primary text-center">
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <WakeNotice />
      <VerifyBanner />

      <main
        id="main"
        className="ui-fade-up mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-24 sm:px-6 sm:py-10 sm:pb-24"
      >
        <Outlet />
      </main>

      <CompareBar />
      <AssistantDock />

      <footer className="border-t border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-heading font-semibold text-ink">UniStay</span>
            <span>Housing Marketplace for University students</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
            <Link to="/privacy" className="font-semibold text-brand hover:text-brand-dark hover:underline">
              Privacy
            </Link>
            <Link to="/terms" className="font-semibold text-brand hover:text-brand-dark hover:underline">
              Terms
            </Link>
            <span>© Copyright: chinthanagbhat@gmail.com</span>
            <span>Further query contact:chinthanagbhat@gmail.com</span>
          </div>
        </div>
      </footer>
    </div>
  );
}