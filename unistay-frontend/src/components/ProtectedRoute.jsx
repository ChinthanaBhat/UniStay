import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";

// Wrap routes that need a logged-in user, optionally limited to certain roles.
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p>Checking your session</p>;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-red-900">
        You do not have access to this page.
      </p>
    );
  }

  return <Outlet />;
}