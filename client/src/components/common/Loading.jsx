export default function Loading({
  message = "Loading...",
}) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-700 motion-reduce:animate-none"
      />

      {message}
    </div>
  );
}