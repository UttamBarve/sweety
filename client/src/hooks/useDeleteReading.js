import { useState } from "react";

import { deleteReading } from "../api/readings.api.js";
import { getSlotLabel } from "../utils/readings.js";
import { formatDisplayDate } from "../utils/date.js";
import { getErrorMessage } from "../utils/error.js";

export default function useDeleteReading(onDeleted) {
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const removeReading = async (reading) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      `Delete the ${getSlotLabel(reading.slot)} reading ` +
      `for ${formatDisplayDate(reading.date)}?\n\n` +
      "This action cannot be undone."
    );

    if (!confirmed) return;

    setDeleteError("");
    setDeletingId(reading.id);

    try {
      await deleteReading(reading.id);

      onDeleted(reading);
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  return {
    removeReading,
    deletingId,
    deleteError,
    clearDeleteError: () => setDeleteError(""),
  };
}