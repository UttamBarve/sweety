import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import request from "supertest";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { env } from "../src/config/env.js";

const runId = `auth-${randomUUID()}`;

let testDatabaseConfirmed = false;

const createUserData = (overrides = {}) => ({
  name: "Test User",
  email: `${runId}-${randomUUID()}@example.com`,
  password: "TestPassword123",
  ...overrides,
});

const registerUser = async (user) => {
  const response = await request(app)
    .post("/api/auth/register")
    .send(user);

  expect(response.status).toBe(201);

  return response;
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

describe("POST /api/auth/register", () => {
  it("registers a new user and normalizes email", async () => {
    const user = createUserData();

    const response = await registerUser({
      ...user,
      email: user.email.toUpperCase(),
    });

    expect(response.body.success).toBe(true);

    expect(response.body.data.user).toEqual({
      id: expect.any(String),
      name: user.name,
      email: user.email,
    });
  });

  it("stores a hashed password", async () => {
    const user = createUserData();

    await registerUser(user);

    const storedUser = await prisma.user.findUnique({
      where: { email: user.email },
    });

    expect(storedUser.passwordHash).not.toBe(user.password);

    expect(
      await bcrypt.compare(
        user.password,
        storedUser.passwordHash
      )
    ).toBe(true);
  });

  it("rejects duplicate email registration", async () => {
    const user = createUserData();

    await registerUser(user);

    const response = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it("handles concurrent duplicate registrations", async () => {
    const user = createUserData();

    const responses = await Promise.all([
      request(app).post("/api/auth/register").send(user),
      request(app).post("/api/auth/register").send(user),
    ]);

    const statuses = responses.map((res) => res.status).sort();

    expect(statuses).toEqual([201, 409]);
  }, 15000);

  it.each([
    ["empty name", { name: " " }],
    ["invalid email", { email: "invalid-email" }],
    ["short password", { password: "123" }],
    ["missing password", { password: undefined }],
    ["password exceeding 72 bytes", {
      password: "😀".repeat(19),
    }],
  ])("rejects registration with %s", async (_, invalidFields) => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(createUserData(invalidFields));

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in and returns a valid JWT", async () => {
    const user = createUserData();

    const registration = await registerUser(user);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: user.password,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data.token).toEqual(
      expect.any(String)
    );

    expect(response.body.data.user).toEqual(
      registration.body.data.user
    );

    const decoded = jwt.verify(
      response.body.data.token,
      env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    expect(decoded.sub).toBe(
      registration.body.data.user.id
    );
  });

  it("rejects an incorrect password", async () => {
    const user = createUserData();

    await registerUser(user);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: "WrongPassword123",
      });

    expect(response.status).toBe(401);

    expect(response.body.message).toBe(
      "Invalid email or password."
    );
  });

  it("rejects an unregistered email", async () => {
    const user = createUserData();

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: user.password,
      });

    expect(response.status).toBe(401);
  });

  it("rejects invalid login inputs", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "invalid-email",
        password: "",
      });

    expect(response.status).toBe(400);
  });
});

describe("GET /api/auth/me", () => {
  it("returns the authenticated user", async () => {
    const user = createUserData();

    const registration = await registerUser(user);

    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: user.password,
      });

    const token = loginResponse.body.data.token;

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.data.user).toEqual(
      registration.body.data.user
    );
  });

  it("rejects requests without a JWT", async () => {
    const response = await request(app)
      .get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  it("rejects an invalid JWT", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("rejects an expired JWT", async () => {
    const token = jwt.sign({}, env.JWT_SECRET, {
      subject: "test-user",
      expiresIn: -1,
      algorithm: "HS256",
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});