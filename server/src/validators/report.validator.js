import { z } from "zod";
import { isValidDate } from "../utils/date.js";

export const reportQuerySchema = z.object({
  date: z
    .string({
      required_error: "Please enter a valid date.",
      invalid_type_error: "Please enter a valid date.",
    })
    .refine(
      isValidDate,
      "Please enter a valid date."
    ),
});