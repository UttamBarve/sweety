import { useEffect, useState } from "react";

import { useAuth } from "../context/AuthContext.jsx";

import { getReport } from "../api/reports.api.js";
import { getErrorMessage } from "../utils/error.js";

import {
  getTodayDate,
  formatDisplayDate,
} from "../utils/date.js";

import { READING_SLOTS } from "../utils/readings.js";
import useDeleteReading from "../hooks/useDeleteReading.js";

import Loading from "../components/common/Loading.jsx";
import ReportSummary from "../components/reports/ReportSummary.jsx";
import ReadingForm from "../components/readings/ReadingForm.jsx";

export default function Dashboard() {
  const { user } = useAuth();

  const [selectedDate, setSelectedDate] = useState(
    getTodayDate
  );

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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

    const loadDashboard = async () => {
      setLoading(true);
      setError("");
      setReport(null);

      try {
        const data = await getReport(
          "daily",
          selectedDate,
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setReport(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => controller.abort();
  }, [selectedDate, refreshCount]);

  const openCreate = (slot) => {
    setMessage("");
    clearDeleteError();

    setEditor({
      reading: null,
      date: selectedDate,
      slot,
    });
  };

  const openEdit = (reading) => {
    setMessage("");
    clearDeleteError();

    setEditor({
      reading,
      date: reading.date,
      slot: reading.slot,
    });
  };

  const handleSaved = (reading) => {
    setMessage(
      editor?.reading
        ? "Reading updated successfully."
        : "Reading added successfully."
    );

    setEditor(null);
    setSelectedDate(reading.date);
    refresh();
  };

  const availableSlots = READING_SLOTS.filter(
    (slot) =>
      !report?.readings.some(
        (reading) => reading.slot === slot.value
      )
  );

  return (
    <div className="space-y-7">

      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Hello, {user.name.split(" ")[0]}
          </h1>

          <p className="mt-2 text-slate-500">
            Your daily blood glucose overview.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="dashboard-date"
              className="field-label"
            >
              Selected date
            </label>

            <input
              id="dashboard-date"
              type="date"
              className="field"
              value={selectedDate}
              min="0001-01-01"
              max={getTodayDate()}
              disabled={busy}
              onChange={(event) => {
                const date = event.target.value;

                if (date && date !== selectedDate) {
                  setMessage("");
                  clearDeleteError();
                  setLoading(true);
                  setSelectedDate(date);
                }
              }}
            />
          </div>

          <button
            className="btn-primary"
            disabled={
              busy ||
              loading ||
              !report ||
              availableSlots.length === 0
            }
            onClick={() =>
              openCreate(availableSlots[0].value)
            }
          >
            + Add reading
          </button>
        </div>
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
          key={
            editor.reading?.id ??
            `new-${editor.date}-${editor.slot}`
          }
          reading={editor.reading}
          initialDate={editor.date}
          initialSlot={editor.slot}
          onSaved={handleSaved}
          onCancel={() => setEditor(null)}
        />
      )}

      {loading && (
        <Loading message="Loading your readings..." />
      )}

      {!loading && error && (
        <div className="surface-card p-6">
          <div className="error-message" role="alert">
            {error}
          </div>

          <button
            className="btn-secondary mt-4"
            onClick={refresh}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && report && (
        <>
          <ReportSummary summary={report.summary} />

          <section className="surface-card p-5 sm:p-7">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">Daily readings</h2>

                <p className="mt-1 text-sm text-slate-500">
                  {formatDisplayDate(selectedDate)}
                </p>
              </div>

              <span className="text-sm font-semibold text-emerald-700">
                {report.summary.count} / 4 recorded
              </span>
            </div>

            <div
              className="mt-5 h-2 overflow-hidden rounded-full bg-emerald-100"
              role="progressbar"
              aria-label="Daily readings recorded"
              aria-valuenow={report.summary.count}
              aria-valuemin={0}
              aria-valuemax={4}
            >
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{
                  width: `${(report.summary.count / 4) * 100}%`,
                }}
              />
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

              {READING_SLOTS.map((slot) => {
                const reading = report.readings.find(
                  (item) => item.slot === slot.value
                );

                return (
                  <div
                    key={slot.value}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <p className="text-sm font-medium text-slate-600">
                      {slot.label}
                    </p>

                    {reading ? (
                      <>
                        <p className="mt-4 text-3xl font-bold text-emerald-900">
                          {reading.value}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          mg/dL
                        </p>

                        <div className="mt-4 flex gap-2">
                          <button
                            className="rounded-md px-2 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                            onClick={() => openEdit(reading)}
                            disabled={busy}
                          >
                            Edit
                          </button>

                          <button
                            className="rounded-md px-2 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                            onClick={() => {
                              setMessage("");
                              removeReading(reading);
                            }}
                            disabled={busy}
                          >
                            {deletingId === reading.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="mt-5 text-sm text-slate-400">
                          No reading recorded
                        </p>

                        <button
                          className="btn-secondary mt-5 w-full"
                          disabled={busy}
                          onClick={() => openCreate(slot.value)}
                        >
                          + Add
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {report.summary.count === 4 && (
              <p className="mt-5 text-center text-sm font-medium text-emerald-700">
                All four readings have been recorded.
              </p>
            )}

          </section>
        </>
      )}
    </div>
  );
}