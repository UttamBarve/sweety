import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/AuthContext.jsx";

import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import GuestRoute from "./routes/GuestRoute.jsx";

import AuthLayout from "./components/layout/AuthLayout.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";

import Loading from "./components/common/Loading.jsx";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Readings from "./pages/Readings.jsx";
import Reports from "./pages/Reports.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  const {
    loading,
    sessionError,
    retrySession,
    logout,
  } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loading message="Checking your session..." />
      </main>
    );
  }

  if (sessionError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="surface-card max-w-md p-6">

          <h1 className="text-xl font-semibold">
            Unable to restore session
          </h1>

          <p
            className="mt-3 text-sm text-slate-500"
            role="alert"
          >
            {sessionError}
          </p>

          <div className="mt-5 flex gap-3">
            <button
              className="btn-primary"
              onClick={retrySession}
            >
              Try again
            </button>

            <button
              className="btn-secondary"
              onClick={logout}
            >
              Sign out
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <Routes>

      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/readings"
            element={<Readings />}
          />

          <Route
            path="/reports"
            element={<Reports />}
          />

        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />

    </Routes>
  );
}