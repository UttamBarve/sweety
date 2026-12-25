import { useEffect, useState } from "react";

import { getReport } from "../api/reports.api.js";
import { getErrorMessage } from "../utils/error.js";

import {
  getTodayDate,
  formatDisplayDate,
  isValidDate,
} from "../utils/date.js";

import Loading from "../components/common/Loading.jsx";
import ReportSummary from "../components/reports/ReportSummary.jsx";
import ReadingList from "../components/readings/ReadingList.jsx";
import GlucoseChart from "../components/reports/GlucoseChart.jsx";

const REPORT_TYPES = [
  {
    value: "daily",
    label: "Daily",
    title: "Daily report",
  },
  {
    value: "mtd",
    label: "Month-to-date",
    title: "Month-to-date report",
  },
  {
    value: "monthly",
    label: "Monthly",
    title: "Previous calendar month report",
  },
];

export default function Reports() {
  const [selectedDate, setSelectedDate] = useState(
    getTodayDate
  );

  const [reportType, setReportType] = useState("daily");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadReport = async () => {
      setReport(null);
      setError("");

      if (!isValidDate(selectedDate)) {
        setLoading(false);
        setError("Please enter a valid date.");
        return;
      }

      setLoading(true);

      try {
        const data = await getReport(
          reportType,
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

    loadReport();

    return () => controller.abort();
  }, [reportType, selectedDate, refreshCount]);

  const handleTypeChange = (type) => {
    if (type === reportType) return;

    setLoading(true);
    setReportType(type);
  };

  const handleDateChange = (event) => {
    const date = event.target.value;
    if (date === selectedDate) return;

    setLoading(true);
    setSelectedDate(date);
  };

  const reportTitle = REPORT_TYPES.find(
    (type) => type.value === reportType
  ).title;

  return (
    <div className="space-y-6">

      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Reports
          </h1>

          <p className="mt-2 text-slate-500">
            Review your blood glucose statistics.
          </p>
        </div>

        <div>
          <label
            htmlFor="report-date"
            className="field-label"
          >
            Selected date
          </label>

          <input
            id="report-date"
            className="field"
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            value={selectedDate}
            onChange={handleDateChange}
          />
        </div>
      </section>

      <section className="surface-card p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-600">
          Report type
        </h2>

        <div
          role="group"
          aria-label="Report type"
          className="grid gap-2 rounded-xl bg-slate-100 p-1.5 sm:grid-cols-3"
        >
          {REPORT_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              aria-pressed={reportType === type.value}
              onClick={() => handleTypeChange(type.value)}
              className={`rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
                reportType === type.value
                  ? "bg-emerald-700 text-white"
                  : "text-slate-600 hover:bg-white"
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        {reportType === "monthly" && (
          <p className="mt-4 text-sm text-slate-500">
            Shows the complete calendar month before the
            selected date's month.
          </p>
        )}
      </section>

      {loading && (
        <Loading message="Generating report..." />
      )}

      {!loading && error && (
        <div className="surface-card p-5">
          <div className="error-message" role="alert">
            {error}
          </div>

          {isValidDate(selectedDate) && (
            <button
              className="btn-secondary mt-4"
              onClick={() =>
                setRefreshCount((previous) => previous + 1)
              }
            >
              Try again
            </button>
          )}
        </div>
      )}

      {!loading && !error && report && (
        <>
          <section className="surface-card p-5">
            <h2 className="text-xl font-semibold">
              {reportTitle}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {report.startDate === report.endDate
                ? formatDisplayDate(report.startDate)
                : `${formatDisplayDate(report.startDate)} – ${formatDisplayDate(report.endDate)}`}
            </p>
          </section>

          <ReportSummary summary={report.summary} />

          {report.summary.count === 0 && (
            <div className="surface-card py-10 text-center">
              <h3 className="font-semibold">
                No readings recorded
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                There are no glucose readings for this period.
              </p>
            </div>
          )}

          {reportType !== "daily" &&
            report.summary.count > 0 && (
              <GlucoseChart data={report.trend} />
            )}

          {reportType === "daily" &&
            report.readings.length > 0 && (
              <section className="surface-card overflow-hidden">
                <div className="border-b border-slate-100 p-5">
                  <h2 className="text-lg font-semibold">
                    Individual readings
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    All readings recorded on the selected date.
                  </p>
                </div>

                <ReadingList readings={report.readings} />
              </section>
            )}
        </>
      )}
    </div>
  );
}