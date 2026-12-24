import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ToastProvider from "./context/ToastProvider";
import AuthProvider from "./context/AuthProvider";
import WishlistProvider from "./context/WishlistProvider";
import CompareProvider from "./context/CompareProvider";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import NotFound from "./pages/NotFound";

const Listings = lazy(() => import("./pages/Listings"));
const ListingDetail = lazy(() => import("./pages/ListingDetail"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const MyInquiries = lazy(() => import("./pages/MyInquiries"));
const Assistant = lazy(() => import("./pages/Assistant"));
const Roommates = lazy(() => import("./pages/Roommates"));
const Account = lazy(() => import("./pages/Account"));
const MyListings = lazy(() => import("./pages/host/MyListings"));
const ListingForm = lazy(() => import("./pages/host/ListingForm"));
const HostInbox = lazy(() => import("./pages/host/HostInbox"));
const HostAnalytics = lazy(() => import("./pages/host/Analytics"));
const Visits = lazy(() => import("./pages/Visits"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const StudentApprovals = lazy(() => import("./pages/admin/StudentApprovals"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <WishlistProvider>
            <CompareProvider>
              <Suspense
                fallback={
                  <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted">
                    Loading...
                  </div>
                }
              >
                <Routes>
                  <Route element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="listings" element={<Listings />} />
                    <Route path="listings/:id" element={<ListingDetail />} />

                    <Route element={<ProtectedRoute roles={["student", "admin"]} />}>
                      <Route path="wishlist" element={<Wishlist />} />
                      <Route path="inquiries" element={<MyInquiries />} />
                      <Route path="assistant" element={<Assistant />} />
                      <Route path="roommates" element={<Roommates />} />
                    </Route>

                    <Route element={<ProtectedRoute roles={["student", "host"]} />}>
                      <Route path="visits" element={<Visits />} />
                    </Route>

                    <Route element={<ProtectedRoute />}>
                      <Route path="account" element={<Account />} />
                    </Route>

                    <Route path="login" element={<Login />} />
                    <Route path="register" element={<Register />} />
                    <Route path="forgot-password" element={<ForgotPassword />} />
                    <Route path="reset-password" element={<ResetPassword />} />
                    <Route path="verify-email" element={<VerifyEmail />} />

                    <Route element={<ProtectedRoute roles={["host"]} />}>
                      <Route path="host/listings" element={<MyListings />} />
                      <Route path="host/listings/new" element={<ListingForm />} />
                      <Route path="host/listings/:id/edit" element={<ListingForm />} />
                      <Route path="host/inquiries" element={<HostInbox />} />
                      <Route path="host/analytics" element={<HostAnalytics />} />
                    </Route>

                    <Route element={<ProtectedRoute roles={["admin"]} />}>
                      <Route path="admin" element={<AdminDashboard />} />
                      <Route path="admin/student-approvals" element={<StudentApprovals />} />
                    </Route>

                    <Route path="privacy" element={<Privacy />} />
                    <Route path="terms" element={<Terms />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </Suspense>
            </CompareProvider>
          </WishlistProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}