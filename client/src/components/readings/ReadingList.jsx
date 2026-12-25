import { formatDisplayDate } from "../../utils/date.js";
import { getSlotLabel } from "../../utils/readings.js";

export default function ReadingList({
  readings,
  onEdit,
  onDelete,
  disabled = false,
  deletingId = null,
}) {
  const showActions = Boolean(onEdit || onDelete);

  if (readings.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        No readings found.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th scope="col" className="whitespace-nowrap px-4 py-4">
              Date
            </th>

            <th scope="col" className="whitespace-nowrap px-4 py-4">
              Time slot
            </th>

            <th scope="col" className="whitespace-nowrap px-4 py-4">
              Glucose
            </th>

            {showActions && (
              <th
                scope="col"
                className="px-4 py-4 text-right"
              >
                Actions
              </th>
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {readings.map((reading) => (
            <tr
              key={reading.id}
              className="hover:bg-slate-50"
            >
              <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                {formatDisplayDate(reading.date)}
              </td>

              <td className="whitespace-nowrap px-4 py-4 font-medium">
                {getSlotLabel(reading.slot)}
              </td>

              <td className="whitespace-nowrap px-4 py-4">
                <span className="font-semibold text-emerald-900">
                  {reading.value}
                </span>

                <span className="ml-1 text-xs text-slate-500">
                  mg/dL
                </span>
              </td>

              {showActions && (
                <td className="px-4 py-4">
                  <div className="flex justify-end gap-2">

                    {onEdit && (
                      <button
                        type="button"
                        className="rounded-md px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                        onClick={() => onEdit(reading)}
                        disabled={disabled}
                        aria-label={`Edit ${getSlotLabel(reading.slot)} on ${reading.date}`}
                      >
                        Edit
                      </button>
                    )}

                    {onDelete && (
                      <button
                        type="button"
                        className="rounded-md px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        onClick={() => onDelete(reading)}
                        disabled={disabled}
                        aria-label={`Delete ${getSlotLabel(reading.slot)} on ${reading.date}`}
                      >
                        {deletingId === reading.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    )}

                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}