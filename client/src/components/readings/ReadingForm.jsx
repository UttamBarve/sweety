import { useId, useState } from "react";

import {
  createReading,
  updateReading,
} from "../../api/readings.api.js";

import {
  getTodayDate,
  isValidDate,
} from "../../utils/date.js";

import { READING_SLOTS } from "../../utils/readings.js";
import { getErrorMessage } from "../../utils/error.js";

export default function ReadingForm({
  reading = null,
  initialDate = getTodayDate(),
  initialSlot = "MORNING",
  onSaved,
  onCancel,
}) {
  const formId = useId();

  const isEditing = Boolean(reading);

  const [form, setForm] = useState({
    date: reading?.date ?? initialDate,
    slot: reading?.slot ?? initialSlot,
    value: reading?.value?.toString() ?? "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    if (form.value.trim() === "") {
      setError("Please enter a glucose value.");
      return;
    }

    const value = Number(form.value);

    if (
      !Number.isInteger(value) ||
      value < 40 ||
      value > 600
    ) {
      setError("Value must be between 40 and 600 mg/dl.");
      return;
    }

    if (!isValidDate(form.date)) {
      setError("Please enter a valid date.");
      return;
    }

    if (form.date > getTodayDate()) {
      setError("Date cannot be in the future.");
      return;
    }

    if (
      !READING_SLOTS.some(
        (slot) => slot.value === form.slot
      )
    ) {
      setError("Please select a valid time slot.");
      return;
    }

    const payload = {
      date: form.date,
      slot: form.slot,
      value,
    };

    setSubmitting(true);

    try {
      const savedReading = isEditing
        ? await updateReading(reading.id, payload)
        : await createReading(payload);

      onSaved(savedReading);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="surface-card p-5 sm:p-7">
      <h2 className="text-xl font-semibold">
        {isEditing ? "Edit reading" : "Add reading"}
      </h2>

      {error && (
        <div className="error-message mt-4" role="alert">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-5"
        noValidate
      >
        <fieldset
          disabled={submitting}
          className="grid gap-4 sm:grid-cols-3"
        >
          <div>
            <label
              htmlFor={`${formId}-date`}
              className="field-label"
            >
              Date
            </label>

            <input
              id={`${formId}-date`}
              className="field"
              type="date"
              name="date"
              value={form.date}
              min="0001-01-01"
              max={getTodayDate()}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-slot`}
              className="field-label"
            >
              Time slot
            </label>

            <select
              id={`${formId}-slot`}
              className="field"
              name="slot"
              value={form.slot}
              onChange={handleChange}
              required
            >
              {READING_SLOTS.map((slot) => (
                <option
                  key={slot.value}
                  value={slot.value}
                >
                  {slot.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${formId}-value`}
              className="field-label"
            >
              Glucose value (mg/dL)
            </label>

            <input
              id={`${formId}-value`}
              className="field"
              type="number"
              inputMode="numeric"
              name="value"
              min={40}
              max={600}
              step={1}
              value={form.value}
              onChange={handleChange}
              placeholder="e.g. 110"
              autoFocus
              required
            />
          </div>
        </fieldset>

        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="btn-primary"
            disabled={submitting}
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Add reading"}
          </button>
        </div>
      </form>
    </section>
  );
}