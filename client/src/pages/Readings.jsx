import { useEffect, useState } from "react";

import {
  getPaginatedReadings,
} from "../api/readings.api.js";

import {
  getErrorMessage,
} from "../utils/error.js";

import {
  getTodayDate,
  isValidDate,
  formatDisplayDate,
} from "../utils/date.js";

import useDeleteReading from "../hooks/useDeleteReading.js";

import ReadingForm from "../components/readings/ReadingForm.jsx";
import ReadingList from "../components/readings/ReadingList.jsx";
import Loading from "../components/common/Loading.jsx";
import Pagination from "../components/common/Pagination.jsx";

const PAGE_SIZE = 20;

const initialFilterDraft = () => {
  const today = getTodayDate();

  return {
    mode: "all",
    date: today,
    startDate: `${today.slice(0, 7)}-01`,
    endDate: today,
  };
};

export default function Readings() {
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const [draft, setDraft] = useState(initialFilterDraft);
  const [filters, setFilters] = useState({});
  const [filterError, setFilterError] = useState("");

  const [editor, setEditor] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);

  const refresh = () => {
    setLoading(true);
    setRefreshCount((previous) => previous + 1);
  };

  const {
    removeReading,
    deletingId,
    deleteError,
    clearDeleteError,
  } = useDeleteReading(() => {
    setMessage("Reading deleted successfully.");
    refresh();
  });

  const busy = Boolean(editor || deletingId);

  useEffect(() => {
    const controller = new AbortController();

    const loadReadings = async () => {
      setLoading(true);
      setError("");

      let redirecting = false;

      try {
        const result = await getPaginatedReadings(
          {
            ...filters,
            page,
            limit: PAGE_SIZE,
          },
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) {
          return;
        }

        const lastPage = Math.max(
          result.pagination.totalPages,
          1
        );

        // Return to a valid page after deletion or editing.
        if (page > lastPage) {
          redirecting = true;
          setPage(lastPage);
          return;
        }

        setReadings(result.data);
        setPagination(result.pagination);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(error));
        }
      } finally {
        if (
          !controller.signal.aborted &&
          !redirecting
        ) {
          setLoading(false);
        }
      }
    };

    loadReadings();

    return () => controller.abort();
  }, [filters, page, refreshCount]);

  const handlePageChange = (nextPage) => {
    if (busy || loading || nextPage === page) {
      return;
    }

    setMessage("");
    clearDeleteError();
    setLoading(true);
    setPage(nextPage);
  };

  const handleFilterChange = (event) => {
    const { name, value } = event.target;

    setDraft((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const applyFilters = (event) => {
    event.preventDefault();

    setFilterError("");

    let updatedFilters = {};

    if (draft.mode === "date") {
      if (!isValidDate(draft.date)) {
        setFilterError("Please enter a valid date.");
        return;
      }

      updatedFilters = {
        date: draft.date,
      };
    }

    if (draft.mode === "range") {
      if (
        !isValidDate(draft.startDate) ||
        !isValidDate(draft.endDate)
      ) {
        setFilterError(
          "Please enter valid start and end dates."
        );
        return;
      }

      if (draft.startDate > draft.endDate) {
        setFilterError(
          "Start date cannot be after end date."
        );
        return;
      }

      updatedFilters = {
        startDate: draft.startDate,
        endDate: draft.endDate,
      };
    }

    setMessage("");
    setLoading(true);
    setPage(1);
    setFilters(updatedFilters);
  };

  const resetFilters = () => {
    setDraft(initialFilterDraft());
    setFilterError("");
    setMessage("");
    setLoading(true);
    setPage(1);
    setFilters({});
  };

  const openCreate = () => {
    setMessage("");
    clearDeleteError();

    const today = getTodayDate();

    const candidate =
      filters.date || filters.endDate || today;

    setEditor({
      reading: null,
      date: candidate > today ? today : candidate,
    });
  };

  const openEdit = (reading) => {
    setMessage("");
    clearDeleteError();

    setEditor({
      reading,
      date: reading.date,
    });
  };

  const handleSaved = (reading) => {
    const outsideFilters =
      (filters.date && filters.date !== reading.date) ||
      (filters.startDate &&
        reading.date < filters.startDate) ||
      (filters.endDate &&
        reading.date > filters.endDate);

    const savedMessage = editor?.reading
      ? "Reading updated successfully."
      : "Reading added successfully.";

    setMessage(
      outsideFilters
        ? `${savedMessage} It is outside the current date filter.`
        : savedMessage
    );

    if (!editor?.reading) {
      setPage(1);
    }

    setEditor(null);
    refresh();
  };

  let filterLabel = "All dates";

  if (filters.date) {
    filterLabel = formatDisplayDate(filters.date);
  }

  if (filters.startDate && filters.endDate) {
    filterLabel =
      `${formatDisplayDate(filters.startDate)} – ` +
      formatDisplayDate(filters.endDate);
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Readings
          </h1>

          <p className="mt-2 text-slate-500">
            View and manage your glucose reading history.
          </p>
        </div>

        <button
          className="btn-primary"
          onClick={openCreate}
          disabled={busy}
        >
          + Add reading
        </button>
      </section>

      {message && (
        <div className="success-message" role="status">
          {message}
        </div>
      )}

      {deleteError && (
        <div className="error-message" role="alert">
          {deleteError}
        </div>
      )}

      {editor && (
        <ReadingForm
          key={editor.reading?.id ?? `new-${editor.date}`}
          reading={editor.reading}
          initialDate={editor.date}
          onSaved={handleSaved}
          onCancel={() => setEditor(null)}
        />
      )}

      <section className="surface-card p-5">
        <h2 className="mb-4 font-semibold">
          Filter readings
        </h2>

        {filterError && (
          <div className="error-message mb-4" role="alert">
            {filterError}
          </div>
        )}

        <form onSubmit={applyFilters} noValidate>
          <fieldset
            disabled={busy}
            className="flex flex-wrap items-end gap-4"
          >
            <div className="w-full sm:w-auto">
              <label
                htmlFor="filter-mode"
                className="field-label"
              >
                Filter by
              </label>

              <select
                id="filter-mode"
                className="field"
                name="mode"
                value={draft.mode}
                onChange={handleFilterChange}
              >
                <option value="all">All readings</option>
                <option value="date">Specific date</option>
                <option value="range">Date range</option>
              </select>
            </div>

            {draft.mode === "date" && (
              <div className="w-full sm:w-auto">
                <label
                  htmlFor="filter-date"
                  className="field-label"
                >
                  Date
                </label>

                <input
                  id="filter-date"
                  className="field"
                  type="date"
                  name="date"
                  min="0001-01-01"
                  value={draft.date}
                  onChange={handleFilterChange}
                />
              </div>
            )}

            {draft.mode === "range" && (
              <>
                <div className="w-full sm:w-auto">
                  <label
                    htmlFor="start-date"
                    className="field-label"
                  >
                    From
                  </label>

                  <input
                    id="start-date"
                    className="field"
                    type="date"
                    name="startDate"
                    min="0001-01-01"
                    value={draft.startDate}
                    onChange={handleFilterChange}
                  />
                </div>

                <div className="w-full sm:w-auto">
                  <label
                    htmlFor="end-date"
                    className="field-label"
                  >
                    To
                  </label>

                  <input
                    id="end-date"
                    className="field"
                    type="date"
                    name="endDate"
                    min="0001-01-01"
                    value={draft.endDate}
                    onChange={handleFilterChange}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn-primary"
            >
              Apply filters
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={resetFilters}
            >
              Reset
            </button>
          </fieldset>
        </form>
      </section>

      <section className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-semibold">
              Reading history
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {filterLabel}
            </p>
          </div>

          {!loading && !error && (
            <span className="text-sm text-slate-500">
              {pagination?.total ?? 0} readings
            </span>
          )}
        </div>

        {loading ? (
          <Loading message="Loading reading history..." />
        ) : error ? (
          <div className="p-5">
            <div className="error-message" role="alert">
              {error}
            </div>

            <button
              onClick={refresh}
              className="btn-secondary mt-4"
            >
              Try again
            </button>
          </div>
        ) : (
          <ReadingList
            readings={readings}
            onEdit={openEdit}
            onDelete={(reading) => {
              setMessage("");
              removeReading(reading);
            }}
            disabled={busy}
            deletingId={deletingId}
          />
        )}
      </section>

      {!loading && !error && pagination && (
        <Pagination
          pagination={pagination}
          onPageChange={handlePageChange}
          loading={busy}
        />
      )}
    </div>
  );
}