import { Link, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { ArrowRightIcon, RobotIcon } from "./Icons";

export default function AssistantDock() {
  const { user } = useAuth();
  const location = useLocation();

  const canUseAssistant =
    user && (user.role === "student" || user.role === "admin");

  if (!canUseAssistant || location.pathname === "/assistant") {
    return null;
  }

  const onListingDetail = /^\/listings\/[^/]+$/.test(location.pathname);

  return (
    <aside
      aria-label="Open AI Housing Assistant"
      className={`fixed right-5 z-40 ${onListingDetail ? "bottom-20 lg:bottom-5" : "bottom-5"}`}
    >
      <Link
        to="/assistant"
        className="group flex items-center gap-3 rounded-card border border-brand/25 bg-white px-4 py-3 shadow-lg transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-brand-dark focus:ring-offset-2"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-btn bg-brand-soft p-1">
          <RobotIcon className="h-9 w-9" />
        </span>
        <span className="text-left">
          <span className="flex items-center gap-2 font-heading text-sm font-bold text-ink">
            <span>Housing Assistant</span>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
              AI
            </span>
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-brand">
            <span>Open assistant page</span>
            <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </span>
      </Link>
    </aside>
  );
}
