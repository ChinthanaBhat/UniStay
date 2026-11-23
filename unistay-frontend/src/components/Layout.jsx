import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 font-semibold focus:outline-none focus:ring-2 focus:ring-brand ${
    isActive ? "text-brand underline underline-offset-4" : "text-ink hover:text-brand"
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to main content
      </a>

      <header className="border-b border-ink/10 bg-white">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3"
        >
          <Link
            to="/"
            className="font-heading text-xl font-bold text-brand focus:outline-none focus:ring-2 focus:ring-brand"
          >
            UniStay
          </Link>

          <div className="flex flex-wrap items-center gap-1">
            <NavLink to="/" end className={linkClass}>
              Home
            </NavLink>
            <NavLink to="/listings" className={linkClass}>
                Browse listings
            </NavLink>
            {user ? (
              <>
              {user.role === "host" && (
  <NavLink to="/host/listings" className={linkClass}>
    My listings
  </NavLink>
)}
                <span className="px-3 py-2 text-sm">
                  Signed in as {user.name} ({user.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-brand px-3 py-2 font-semibold text-brand hover:bg-brand hover:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Log in
                </NavLink>
                <NavLink to="/register" className={linkClass}>
                  Create account
                </NavLink>
              </>
            )}
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-ink/10 bg-white py-4 text-center text-sm">
        UniStay, final year MCA project, BIT Bangalore
      </footer>
    </div>
  );
}