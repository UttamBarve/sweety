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
  TEST_DATABASE_URL: z.string().url(),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("8h"),

  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  APP_TIMEZONE: z.string().default("Asia/Kolkata"),
});

export const env = envSchema.parse(process.env);