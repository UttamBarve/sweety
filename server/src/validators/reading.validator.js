import { z } from "zod";

import {
  getTodayDate,
  isValidDate,
} from "../utils/date.js";

export const READING_SLOTS = [
  "MORNING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
];

const calendarDateSchema = z
  .string({
    required_error: "Please enter a valid date.",
    invalid_type_error: "Please enter a valid date.",
  })
  .refine(isValidDate, "Please enter a valid date.");

const readingDateSchema = calendarDateSchema.refine(
  (date) => !isValidDate(date) || date <= getTodayDate(),
  "Date cannot be in the future."
);

const valueError = "Value must be between 40 and 600 mg/dl.";

const glucoseValueSchema = z.preprocess(
  (value) => {
    if (value === null || value === "") {
      return undefined;
    }

    return value;
  },
  z
    .number({
      required_error: "Please enter a glucose value.",
      invalid_type_error: valueError,
    })
    .int(valueError)
    .min(40, valueError)
    .max(600, valueError)
);

export const readingSchema = z.object({
  date: readingDateSchema,

  slot: z.enum(READING_SLOTS, {
    errorMap: () => ({
      message: "Please select a valid time slot.",
    }),
  }),

  value: glucoseValueSchema,
});

// Validates positive integer query parameters.
const paginationIntegerSchema = (
  defaultValue,
  maximum,
  message
) =>
  z
    .string({
      invalid_type_error: message,
    })
    .regex(/^[1-9]\d*$/, message)
    .transform(Number)
    .pipe(
      z.number()
        .int(message)
        .min(1, message)
        .max(maximum, message)
    )
    .default(String(defaultValue));

export const readingQuerySchema = z
  .object({
    date: calendarDateSchema.optional(),
    startDate: calendarDateSchema.optional(),
    endDate: calendarDateSchema.optional(),

    page: paginationIntegerSchema(
      1,
      Number.MAX_SAFE_INTEGER,
      "Page must be a positive integer."
    ),

    limit: paginationIntegerSchema(
      20,
      100,
      "Limit must be an integer between 1 and 100."
    ),
  })
  .superRefine((query, ctx) => {
    const { date, startDate, endDate } = query;

    if (date && (startDate || endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Date cannot be combined with date range filters.",
      });

      return;
    }

    if (
      (startDate && !endDate) ||
      (!startDate && endDate)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both startDate and endDate are required.",
      });

      return;
    }

    if (startDate && endDate && startDate > endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Start date cannot be after end date.",
      });
    }
  });