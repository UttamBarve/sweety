import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),

  NODE_ENV: z.enum([
    "development",
    "production",
    "test"
  ]).default("development"),

  DATABASE_URL: z.string().url(),
  TEST_DATABASE_URL: z.string().url().optional(),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("8h"),

  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  APP_TIMEZONE: z.string().default("Asia/Kolkata"),
}).superRefine((data, ctx) => {
  if (data.NODE_ENV !== "production" && !data.TEST_DATABASE_URL) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["TEST_DATABASE_URL"],
      message: "TEST_DATABASE_URL is required outside production.",
    });
  }
});

export const env = envSchema.parse(process.env);