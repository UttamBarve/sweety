import bcrypt from "bcrypt";
import { prisma } from "../src/config/prisma.js";
import { env } from "../src/config/env.js";
import {
  getTodayDate,
  toDatabaseDate,
} from "../src/utils/date.js";

const DEMO_EMAIL = "demo@sweety.example";
const DEMO_PASSWORD = "SweetyDemo123";

const SLOTS = [
  "MORNING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
];
const verifyEnvironment = () => {
  const databaseUrl = new URL(env.DATABASE_URL);

  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(
    databaseUrl.hostname
  );

  const hostedDemo = process.argv.includes("--hosted-demo");

  const isAllowed = hostedDemo
    ? env.NODE_ENV === "production" &&
      databaseUrl.hostname.endsWith(".neon.tech") &&
      !databaseUrl.hostname.includes("-pooler") &&
      databaseUrl.pathname === "/sweety"
    : env.NODE_ENV === "development" &&
      isLocal &&
      databaseUrl.pathname === "/sweety";

  if (!isAllowed) {
    throw new Error("Database seeding is not allowed in this environment.");
  }
};
const generateReadings = (userId) => {
  const today = toDatabaseDate(getTodayDate());

  const previousMonthStart = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1)
  );

  const readings = [];

  for (
    const date = new Date(previousMonthStart);
    date < today;
    date.setUTCDate(date.getUTCDate() + 1)
  ) {
    const day = date.getUTCDate();

    // Leave some dates empty to demonstrate chart gaps.
    if (day % 4 === 0) continue;

    const slotCount = day % 3 === 0 ? 3 : 4;

    for (let i = 0; i < slotCount; i++) {
      readings.push({
        userId,
        date: new Date(date),
        slot: SLOTS[i],
        value: 100 + ((day * 7 + i * 23) % 85),
      });
    }
  }

  // Leave two available slots for today's demonstration.
  readings.push(
    {
      userId,
      date: today,
      slot: "MORNING",
      value: 108,
    },
    {
      userId,
      date: today,
      slot: "AFTER_BREAKFAST",
      value: 146,
    }
  );

  return readings;
};

const main = async () => {
  verifyEnvironment();

  console.log("Starting database seed...");

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const user = await prisma.user.upsert({
    where: {
      email: DEMO_EMAIL,
    },
    update: {},
    create: {
      name: "Demo User",
      email: DEMO_EMAIL,
      passwordHash,
    },
  });

  if (!(await bcrypt.compare(DEMO_PASSWORD, user.passwordHash))) {
    throw new Error("Existing demo account has a different password.");
  }

  const readings = generateReadings(user.id);

  const result = await prisma.reading.createMany({
    data: readings,
    skipDuplicates: true,
  });

  const total = await prisma.reading.count({
    where: { userId: user.id },
  });

  console.log(`New readings created: ${result.count}`);
  console.log(`Total demo readings: ${total}`);
  console.log("Database seeded successfully!");
  console.log(`Email: ${DEMO_EMAIL}`);
  console.log(`Password: ${DEMO_PASSWORD}`);
};

main()
  .catch((error) => {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });