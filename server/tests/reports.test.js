import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { env } from "../src/config/env.js";
import { toDatabaseDate } from "../src/utils/date.js";

const BASE_URL = "/api/reports";

const runId = `reports-${randomUUID()}`;

let userA;
let userB;

let testDatabaseConfirmed = false;

const emptySummary = {
  highest: null,
  lowest: null,
  average: null,
  count: 0,
};

const createTestUser = async (name) => {
  const credentials = {
    name,
    email: `${runId}-${randomUUID()}@example.com`,
    password: "ReportPassword123",
  };

  const registration = await request(app)
    .post("/api/auth/register")
    .send(credentials);

  expect(registration.status).toBe(201);

  const login = await request(app)
    .post("/api/auth/login")
    .send({
      email: credentials.email,
      password: credentials.password,
    });

  expect(login.status).toBe(200);

  return login.body.data;
};

const seedReadings = async (userId, readings) => {
  await prisma.reading.createMany({
    data: readings.map(([date, slot, value]) => ({
      userId,
      date: toDatabaseDate(date),
      slot,
      value,
    })),
  });
};

const getReport = (type, date, token = userA.token) => {
  const req = request(app)
    .get(`${BASE_URL}/${type}`)
    .set("Authorization", `Bearer ${token}`);

  if (date !== undefined) {
    req.query({ date });
  }

  return req;
};

beforeAll(async () => {
  if (
    env.NODE_ENV !== "test" ||
    new URL(env.TEST_DATABASE_URL).pathname !== "/sweety_test"
  ) {
    throw new Error("Tests must use the sweety_test database.");
  }

  const [database] = await prisma.$queryRaw`
    SELECT current_database() AS name
  `;

  if (database.name !== "sweety_test") {
    throw new Error("Connected to an incorrect database.");
  }

  testDatabaseConfirmed = true;

  userA = await createTestUser("Report Test User A");
  userB = await createTestUser("Report Test User B");

  await seedReadings(userA.user.id, [
    ["2023-11-30", "MORNING", 88],
    ["2023-12-01", "MORNING", 80],
    ["2023-12-31", "AFTER_DINNER", 120],

    ["2024-01-01", "MORNING", 200],
    ["2024-01-31", "MORNING", 100],

    ["2024-02-01", "MORNING", 90],
    ["2024-02-14", "MORNING", 100],
    ["2024-02-15", "AFTER_DINNER", 155],
    ["2024-02-15", "MORNING", 101],
    ["2024-02-15", "AFTER_BREAKFAST", 120],
    ["2024-02-16", "MORNING", 180],
    ["2024-02-29", "AFTER_DINNER", 150],

    ["2024-03-01", "MORNING", 160],
    ["2024-03-15", "MORNING", 170],

    ["2024-04-01", "MORNING", 80],
    ["2024-04-30", "MORNING", 100],
    ["2024-05-01", "MORNING", 150],

    ["2024-09-01", "MORNING", 100],
    ["2024-09-01", "AFTER_BREAKFAST", 100],
    ["2024-09-01", "AFTER_LUNCH", 100],
    ["2024-09-01", "AFTER_DINNER", 101],

    ["2025-02-28", "MORNING", 90],
    ["2025-03-01", "MORNING", 130],
  ]);

  await seedReadings(userB.user.id, [
    ["2024-02-15", "MORNING", 600],
    ["2024-02-29", "AFTER_LUNCH", 40],
  ]);
}, 20000);

afterAll(async () => {
  try {
    if (testDatabaseConfirmed) {
      await prisma.user.deleteMany({
        where: {
          email: {
            startsWith: `${runId}-`,
          },
        },
      });
    }
  } finally {
    await prisma.$disconnect();
  }
});

describe("Daily reports", () => {
  it("calculates the correct daily statistics", async () => {
    const response = await getReport(
      "daily",
      "2024-02-15"
    );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    const { data } = response.body;

    expect(data.type).toBe("daily");
    expect(data.startDate).toBe("2024-02-15");
    expect(data.endDate).toBe("2024-02-15");

    expect(data.summary).toEqual({
      highest: 155,
      lowest: 101,
      average: 125.3,
      count: 3,
    });
  });

  it("returns readings in chronological slot order", async () => {
    const response = await getReport(
      "daily",
      "2024-02-15"
    );

    expect(response.body.data.readings).toHaveLength(3);

    expect(
      response.body.data.readings.map(
        ({ slot, value }) => ({ slot, value })
      )
    ).toEqual([
      { slot: "MORNING", value: 101 },
      { slot: "AFTER_BREAKFAST", value: 120 },
      { slot: "AFTER_DINNER", value: 155 },
    ]);
  });

  it("rounds averages correctly at the midpoint", async () => {
    const response = await getReport(
      "daily",
      "2024-09-01"
    );

    expect(response.body.data.summary.average).toBe(100.3);
  });

  it("returns an empty daily report", async () => {
    const response = await getReport(
      "daily",
      "2024-02-20"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "daily",
      startDate: "2024-02-20",
      endDate: "2024-02-20",
      summary: emptySummary,
      readings: [],
    });
  });
});

describe("Month-to-date reports", () => {
  it("includes readings from month start through selected date", async () => {
    const response = await getReport(
      "mtd",
      "2024-02-15"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "mtd",
      trend: expect.any(Array),
      startDate: "2024-02-01",
      endDate: "2024-02-15",
      summary: {
        highest: 155,
        lowest: 90,
        average: 113.2,
        count: 5,
      },
    });
  });

  it("handles the first day of a month", async () => {
    const response = await getReport(
      "mtd",
      "2024-02-01"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "mtd",
      trend: expect.any(Array),
      startDate: "2024-02-01",
      endDate: "2024-02-01",
      summary: {
        highest: 90,
        lowest: 90,
        average: 90,
        count: 1,
      },
    });
  });

  it("returns empty month-to-date statistics", async () => {
    const response = await getReport(
      "mtd",
      "2024-06-10"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "mtd",
      trend: expect.any(Array),
      startDate: "2024-06-01",
      endDate: "2024-06-10",
      summary: emptySummary,
    });
  });
});

describe("Monthly reports", () => {
  it("includes the previous month and leap day", async () => {
    const response = await getReport(
      "monthly",
      "2024-03-15"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "monthly",
      trend: expect.any(Array),
      startDate: "2024-02-01",
      endDate: "2024-02-29",
      summary: {
        highest: 180,
        lowest: 90,
        average: 128,
        count: 7,
      },
    });
  });

  it("handles a 31-day previous month", async () => {
    const response = await getReport(
      "monthly",
      "2024-02-15"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "monthly",
      trend: expect.any(Array),
      startDate: "2024-01-01",
      endDate: "2024-01-31",
      summary: {
        highest: 200,
        lowest: 100,
        average: 150,
        count: 2,
      },
    });
  });

  it("handles January to December year transition", async () => {
    const response = await getReport(
      "monthly",
      "2024-01-15"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "monthly",
      trend: expect.any(Array),
      startDate: "2023-12-01",
      endDate: "2023-12-31",
      summary: {
        highest: 120,
        lowest: 80,
        average: 100,
        count: 2,
      },
    });
  });

  it("handles February in a non-leap year", async () => {
    const response = await getReport(
      "monthly",
      "2025-03-15"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "monthly",
      trend: expect.any(Array),
      startDate: "2025-02-01",
      endDate: "2025-02-28",
      summary: {
        highest: 90,
        lowest: 90,
        average: 90,
        count: 1,
      },
    });
  });

  it("handles a 30-day previous month", async () => {
    const response = await getReport(
      "monthly",
      "2024-05-15"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "monthly",
      trend: expect.any(Array),
      startDate: "2024-04-01",
      endDate: "2024-04-30",
      summary: {
        highest: 100,
        lowest: 80,
        average: 90,
        count: 2,
      },
    });
  });

  it("returns an empty monthly report", async () => {
    const response = await getReport(
      "monthly",
      "2024-08-15"
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      type: "monthly",
      trend: expect.any(Array),
      startDate: "2024-07-01",
      endDate: "2024-07-31",
      summary: emptySummary,
    });
  });
});

describe("Report ownership", () => {
  it.each([
    ["daily", "2024-02-15", 600, 600, 600, 1],
    ["mtd", "2024-02-15", 600, 600, 600, 1],
    ["monthly", "2024-03-15", 600, 40, 320, 2],
  ])(
    "returns only the user's own %s report",
    async (
      type,
      date,
      highest,
      lowest,
      average,
      count
    ) => {
      const response = await getReport(
        type,
        date,
        userB.token
      );

      expect(response.status).toBe(200);

      expect(response.body.data.summary).toEqual({
        highest,
        lowest,
        average,
        count,
      });
    }
  );
});

describe("Report authentication and validation", () => {
  it.each(["daily", "mtd", "monthly"])(
    "protects the %s endpoint",
    async (type) => {
      const response = await request(app)
        .get(`${BASE_URL}/${type}`)
        .query({ date: "2024-02-15" });

      expect(response.status).toBe(401);
    }
  );

  it.each(["daily", "mtd", "monthly"])(
    "requires a selected date for %s reports",
    async (type) => {
      const response = await getReport(type);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    }
  );

  it.each([
    "invalid-date",
    "2024-02-30",
    "2025-02-29",
    "0000-01-01",
  ])(
    "rejects invalid report date: %s",
    async (date) => {
      const response = await getReport("daily", date);

      expect(response.status).toBe(400);

      expect(response.body.message).toBe(
        "Please enter a valid date."
      );
    }
  );

  it("rejects a previous month outside the supported range", async () => {
    const response = await getReport(
      "monthly",
      "0001-01-15"
    );

    expect(response.status).toBe(400);
  });
});