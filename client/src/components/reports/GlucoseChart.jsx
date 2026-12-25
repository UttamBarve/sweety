import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

export default function GlucoseChart({ data = [] }) {
  const hasReadings = data.some(
    (item) => typeof item.average === "number"
  );

  return (
    <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900">
        Glucose Trends
      </h2>

      <p className="mt-1 text-sm text-gray-500">
        Daily average glucose levels (mg/dL)
      </p>

      {!hasReadings ? (
        <div className="py-16 text-center text-sm text-gray-500">
          No readings available for this period.
        </div>
      ) : (
        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 10, right: 15, left: 0, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e5e7eb"
              />

              <XAxis
                dataKey="date"
                tickFormatter={(date) => date.slice(-2)}
                tick={{ fontSize: 12 }}
              />

              <YAxis
                domain={[0, "auto"]}
                tick={{ fontSize: 12 }}
                width={45}
              />

              <Tooltip
                formatter={(value) => [
                  `${Number(value).toFixed(1)} mg/dL`,
                  "Daily average",
                ]}
                labelFormatter={(date) => `Date: ${date}`}
              />

              <Line
                type="linear"
                dataKey="average"
                stroke="#059669"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 6 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}