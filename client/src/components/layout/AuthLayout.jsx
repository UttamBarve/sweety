import { Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        <div className="mb-8 text-center">
          <div className="brand-mark mx-auto mb-3">
            S
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-emerald-900">
            Sweety
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Your personal blood glucose tracker
          </p>
        </div>

        <div className="surface-card p-6 sm:p-8">
          <Outlet />
        </div>
      </div>
    </main>
  );
}