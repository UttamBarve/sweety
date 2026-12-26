import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";

import request from "supertest";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";

const runId = `readings-${randomUUID()}`;

const BASE_URL = "/api/readings";

const slots = [
  "MORNING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
];

const sampleReading = {
  date: "2024-02-29",
  slot: "MORNING",
  value: 110,
};

let userA;
let userB;

let testDatabaseConfirmed = false;

const createTestUser = async (name) => {
  const credentials = {
    name,
    email: `${runId}-${randomUUID()}@example.com`,
    password: "TestPassword123",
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

const api = (method, path = BASE_URL, token = userA.token) => {
  return request(app)
    [method](path)
    .set("Authorization", `Bearer ${token}`);
};

const createReading = async (
  overrides = {},
  token = userA.token
) => {
  const response = await api("post", BASE_URL, token)
    .send({
      ...sampleReading,
      ...overrides,
    });

  expect(response.status).toBe(201);

  return response.body.data;
};

const fillDailySlots = async (
  date = sampleReading.date,
  token = userA.token
) => {
  const readings = [];

  for (const slot of slots) {
    const reading = await createReading(
      { date, slot },
      token
    );

    readings.push(reading);
  }

  return readings;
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

  userA = await createTestUser("Reading Test User A");
  userB = await createTestUser("Reading Test User B");
}, 20000);

beforeEach(async () => {
  await prisma.reading.deleteMany({
    where: {
      userId: {
        in: [
          userA.user.id,
          userB.user.id,
        ],
      },
    },
  });
});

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

describe("Reading CRUD", () => {
  it("creates a glucose reading", async () => {
    const reading = await createReading();

    expect(reading).toEqual({
      id: expect.any(String),
      ...sampleReading,
    });
  });

  it("returns all readings belonging to the user", async () => {
    await createReading();

    await createReading({
      slot: "AFTER_BREAKFAST",
    });

    await createReading({}, userB.token);

    const response = await api("get");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });

  it("returns an individual reading", async () => {
    const reading = await createReading();

    const response = await api(
      "get",
      `${BASE_URL}/${reading.id}`
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(reading);
  });

  it("updates a reading", async () => {
    const reading = await createReading();

    const updatedData = {
      date: "2024-03-01",
      slot: "AFTER_LUNCH",
      value: 160,
    };

    const response = await api(
      "put",
      `${BASE_URL}/${reading.id}`
    ).send(updatedData);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      id: reading.id,
      ...updatedData,
    });
  });

  it("deletes a reading", async () => {
    const reading = await createReading();

    const response = await api(
      "delete",
      `${BASE_URL}/${reading.id}`
    );

    expect(response.status).toBe(204);

    const deletedReading = await api(
      "get",
      `${BASE_URL}/${reading.id}`
    );

    expect(deletedReading.status).toBe(404);
  });

  it("returns an empty array when no readings exist", async () => {
    const response = await api("get");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });
});

describe("Reading validation", () => {
  it.each([
    [
      "missing value",
      { value: undefined },
      "Please enter a glucose value.",
    ],
    [
      "empty value",
      { value: "" },
      "Please enter a glucose value.",
    ],
    [
      "null value",
      { value: null },
      "Please enter a glucose value.",
    ],
    [
      "value below 40",
      { value: 39 },
      "Value must be between 40 and 600 mg/dl.",
    ],
    [
      "value above 600",
      { value: 601 },
      "Value must be between 40 and 600 mg/dl.",
    ],
    [
      "decimal value",
      { value: 110.5 },
      "Value must be between 40 and 600 mg/dl.",
    ],
    [
      "string value",
      { value: "110" },
      "Value must be between 40 and 600 mg/dl.",
    ],
    [
      "invalid slot",
      { slot: "EVENING" },
      "Please select a valid time slot.",
    ],
    [
      "impossible date",
      { date: "2024-02-30" },
      "Please enter a valid date.",
    ],
    [
      "invalid leap year date",
      { date: "2025-02-29" },
      "Please enter a valid date.",
    ],
    [
      "invalid date format",
      { date: "29-02-2024" },
      "Please enter a valid date.",
    ],
    [
      "future date",
      { date: "9999-12-31" },
      "Date cannot be in the future.",
    ],
  ])(
    "rejects %s",
    async (_, overrides, expectedMessage) => {
      const response = await api("post").send({
        ...sampleReading,
        ...overrides,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      expect(response.body.message).toBe(
        expectedMessage
      );
    }
  );

  it.each([40, 600])(
    "accepts boundary value %i",
    async (value) => {
      const reading = await createReading({ value });

      expect(reading.value).toBe(value);
    }
  );

  it("validates updated reading values", async () => {
    const reading = await createReading();

    const response = await api(
      "put",
      `${BASE_URL}/${reading.id}`
    ).send({
      ...sampleReading,
      value: 700,
    });

    expect(response.status).toBe(400);
  });
});

describe("Daily reading constraints", () => {
  it("rejects duplicate time slots", async () => {
    await createReading();

    const response = await api("post")
      .send(sampleReading);

    expect(response.status).toBe(409);

    expect(response.body.message).toBe(
      "You already have a morning reading for this date."
    );
  });

  it("allows four readings but rejects a fifth", async () => {
    await fillDailySlots();

    const response = await api("post")
      .send(sampleReading);

    expect(response.status).toBe(409);

    expect(response.body.message).toBe(
      "You can add only 4 readings per day."
    );

    const list = await api("get");

    expect(list.body.data).toHaveLength(4);
  });

  it("allows identical slots on different dates", async () => {
    await createReading();

    await createReading({
      date: "2024-03-01",
    });

    const response = await api("get");

    expect(response.body.data).toHaveLength(2);
  });

  it("allows editing an existing slot when all slots are filled", async () => {
    const readings = await fillDailySlots();

    const response = await api(
      "put",
      `${BASE_URL}/${readings[0].id}`
    ).send({
      ...sampleReading,
      value: 150,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.value).toBe(150);
  });

  it("rejects editing into an existing slot", async () => {
    const first = await createReading();

    await createReading({
      slot: "AFTER_BREAKFAST",
    });

    const response = await api(
      "put",
      `${BASE_URL}/${first.id}`
    ).send({
      ...sampleReading,
      slot: "AFTER_BREAKFAST",
    });

    expect(response.status).toBe(409);
  });

  it("rejects moving a reading to a full day", async () => {
    await fillDailySlots();

    const reading = await createReading({
      date: "2024-03-01",
    });

    const response = await api(
      "put",
      `${BASE_URL}/${reading.id}`
    ).send(sampleReading);

    expect(response.status).toBe(409);

    expect(response.body.message).toBe(
      "You can add only 4 readings per day."
    );
  });

  it("handles concurrent duplicate requests", async () => {
    const responses = await Promise.all([
      api("post").send(sampleReading),
      api("post").send(sampleReading),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort();

    expect(statuses).toEqual([201, 409]);
  });

  it("enforces separate daily limits for each user", async () => {
    await fillDailySlots();

    const reading = await createReading({}, userB.token);

    expect(reading.value).toBe(110);

    const response = await api(
      "get",
      BASE_URL,
      userB.token
    );

    expect(response.body.data).toHaveLength(1);
  });
});

describe("Reading filters and sorting", () => {
  beforeEach(async () => {
    await createReading();

    await createReading({
      date: "2024-03-01",
      slot: "AFTER_DINNER",
    });

    await createReading({
      date: "2024-03-01",
      slot: "AFTER_BREAKFAST",
    });

    await createReading({
      date: "2024-03-01",
      slot: "MORNING",
    });
  });

  it("filters readings by date", async () => {
    const response = await api(
      "get",
      `${BASE_URL}?date=2024-02-29`
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].date).toBe(
      "2024-02-29"
    );
  });

  it("filters readings using inclusive date boundaries", async () => {
    const response = await api(
      "get",
      `${BASE_URL}?startDate=2024-02-29&endDate=2024-03-01`
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(4);
  });

  it("sorts by descending date and chronological slot order", async () => {
    const response = await api("get");

    expect(
      response.body.data.map(({ date, slot }) => ({
        date,
        slot,
      }))
    ).toEqual([
      { date: "2024-03-01", slot: "MORNING" },
      { date: "2024-03-01", slot: "AFTER_BREAKFAST" },
      { date: "2024-03-01", slot: "AFTER_DINNER" },
      { date: "2024-02-29", slot: "MORNING" },
    ]);
  });

  it.each([
    "date=invalid",
    "startDate=2024-02-29",
    "endDate=2024-03-01",
    "startDate=2024-03-01&endDate=2024-02-29",
    "date=2024-02-29&startDate=2024-02-29&endDate=2024-03-01",
  ])("rejects invalid filters: %s", async (query) => {
    const response = await api(
      "get",
      `${BASE_URL}?${query}`
    );

    expect(response.status).toBe(400);
  });
});

describe("Authentication and reading ownership", () => {
  it("rejects requests without authentication", async () => {
    const response = await request(app).get(BASE_URL);

    expect(response.status).toBe(401);
  });

  it("prevents accessing another user's reading", async () => {
    const reading = await createReading();

    const response = await api(
      "get",
      `${BASE_URL}/${reading.id}`,
      userB.token
    );

    expect(response.status).toBe(404);
  });

  it("prevents updating another user's reading", async () => {
    const reading = await createReading();

    const response = await api(
      "put",
      `${BASE_URL}/${reading.id}`,
      userB.token
    ).send({
      ...sampleReading,
      value: 190,
    });

    expect(response.status).toBe(404);
  });

  it("prevents deleting another user's reading", async () => {
    const reading = await createReading();

    const response = await api(
      "delete",
      `${BASE_URL}/${reading.id}`,
      userB.token
    );

    expect(response.status).toBe(404);

    const original = await api(
      "get",
      `${BASE_URL}/${reading.id}`
    );

    expect(original.status).toBe(200);
  });

  it("ignores user IDs supplied in request bodies", async () => {
    const reading = await createReading({
      userId: userB.user.id,
    });

    const storedReading = await prisma.reading.findUnique({
      where: {
        id: reading.id,
      },
    });

    expect(storedReading.userId).toBe(userA.user.id);
  });
});

describe("Reading pagination", () => {
  it("uses default pagination of 20 readings", async () => {
    await prisma.reading.createMany({
      data: Array.from({ length: 21 }, (_, index) => ({
        userId: userA.user.id,
        date: new Date(Date.UTC(2024, 2, index + 1)),
        slot: "MORNING",
        value: 110,
      })),
    });

    const response = await api("get");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(20);

    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 21,
      totalPages: 2,
    });
  });

  it("preserves chronological sorting across pages", async () => {
    await createReading({ slot: "AFTER_DINNER" });
    await createReading({ slot: "MORNING" });
    await createReading({ slot: "AFTER_LUNCH" });
    await createReading({ slot: "AFTER_BREAKFAST" });

    await createReading({
      date: "2024-02-28",
    });

    const first = await api(
      "get",
      `${BASE_URL}?page=1&limit=2`
    );

    const second = await api(
      "get",
      `${BASE_URL}?page=2&limit=2`
    );

    const third = await api(
      "get",
      `${BASE_URL}?page=3&limit=2`
    );

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(third.status).toBe(200);

    expect(
      first.body.data.map((item) => item.slot)
    ).toEqual([
      "MORNING",
      "AFTER_BREAKFAST",
    ]);

    expect(
      second.body.data.map((item) => item.slot)
    ).toEqual([
      "AFTER_LUNCH",
      "AFTER_DINNER",
    ]);

    expect(third.body.data).toHaveLength(1);

    expect(third.body.data[0].date).toBe(
      "2024-02-28"
    );

    expect(second.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
  });

  it("combines pagination with date and ownership filters", async () => {
    await fillDailySlots();

    await createReading({
      date: "2024-03-01",
    });

    await createReading({}, userB.token);

    const response = await api(
      "get",
      `${BASE_URL}?date=2024-02-29&page=2&limit=2`
    );

    expect(response.status).toBe(200);

    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 4,
      totalPages: 2,
    });

    expect(
      response.body.data.map((item) => item.slot)
    ).toEqual([
      "AFTER_LUNCH",
      "AFTER_DINNER",
    ]);
  });

  it("combines pagination with inclusive date ranges", async () => {
    await createReading();

    await createReading({
      date: "2024-03-01",
    });

    await createReading({
      date: "2024-03-02",
    });

    const response = await api(
      "get",
      `${BASE_URL}?startDate=2024-02-29&endDate=2024-03-01&page=1&limit=1`
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].date).toBe(
      "2024-03-01"
    );

    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    });
  });

  it("handles empty and out-of-range pages", async () => {
    const empty = await api("get");

    expect(empty.status).toBe(200);
    expect(empty.body.data).toEqual([]);

    expect(empty.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });

    await createReading();

    const response = await api(
      "get",
      `${BASE_URL}?page=2&limit=1`
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);

    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 1,
      total: 1,
      totalPages: 1,
    });
  });

  it("does not affect daily reports", async () => {
    await fillDailySlots();

    const response = await api(
      "get",
      `/api/reports/daily?date=${sampleReading.date}`
    );

    expect(response.status).toBe(200);
    expect(response.body.data.readings).toHaveLength(4);
    expect(response.body.data.summary.count).toBe(4);
  });

  it.each([
    "page=0",
    "page=-1",
    "page=1.5",
    "page=abc",
    "page=9007199254740992",
    "limit=0",
    "limit=101",
    "limit=2.5",
    "limit=",
    "page=1&page=2",
  ])("rejects invalid pagination: %s", async (query) => {
    const response = await api(
      "get",
      `${BASE_URL}?${query}`
    );

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});