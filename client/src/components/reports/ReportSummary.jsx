export default function ReportSummary({ summary }) {
  const metrics = [
    {
      label: "Highest",
      value: summary.highest,
      unit: "mg/dL",
    },
    {
      label: "Lowest",
      value: summary.lowest,
      unit: "mg/dL",
    },
    {
      label: "Average",

      value:
        summary.average === null
          ? null
          : Number(summary.average).toFixed(1),

      unit: "mg/dL",
    },
    {
      label: "Total readings",
      value: summary.count,
      unit: "readings",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map(({ label, value, unit }) => (
        <div
          key={label}
          className="surface-card p-4 sm:p-6"
        >
          <p className="text-sm font-medium text-slate-500">
            {label}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-emerald-950">
            {value ?? "—"}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {unit}
          </p>
        </div>
      ))}
    </div>
  );
}