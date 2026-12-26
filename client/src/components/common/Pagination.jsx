export default function Pagination({
  pagination,
  onPageChange,
  loading = false,
}) {
  if (!pagination || pagination.total === 0) {
    return null;
  }

  const { page, limit, total, totalPages } = pagination;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-4">
      <p className="text-sm text-slate-500">
        Showing {start}–{end} of {total} readings
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>

        <span className="text-sm font-medium text-slate-600">
          {page} / {totalPages}
        </span>

        <button
          type="button"
          className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}