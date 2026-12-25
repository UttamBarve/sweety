import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="surface-card w-full max-w-md p-8 text-center">
        <p className="text-5xl font-bold text-emerald-700">
          404
        </p>

        <h1 className="mt-4 text-xl font-semibold">
          Page not found
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          The page you are looking for does not exist.
        </p>

        <Link
          to="/dashboard"
          className="btn-primary mt-6 inline-flex"
        >
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}