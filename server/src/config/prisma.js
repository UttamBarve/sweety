import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: env.NODE_ENV === "test"
        ? env.TEST_DATABASE_URL
        : env.DATABASE_URL,
    },
  },
});