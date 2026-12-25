import {
  describe,
  it,
  expect,
  beforeEach,
  vi,
} from "vitest";

import { prisma } from "../src/config/prisma.js";

import {
  getMtdReport,
  getMonthlyReport,
} from "../src/services/report.service.js";

vi.mock("../src/config/prisma.js", () => ({
  prisma: {
    reading: {
      groupBy: vi.fn(),
    },
  },
}));

vi.mock("../src/services/reading.service.js", () => ({
  getReadings: vi.fn(),
}));

describe("Report trends", () => {
  const userId = "test-user";

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("calculates daily averages and the correct overall average", async () => {
    prisma.reading.groupBy.mockResolvedValue([
      {
        date: new Date("2026-12-01"),
        _max: { value: 141 },
        _min: { value: 100 },
        _sum: { value: 241 },
        _count: { _all: 2 },
      },
      {
        date: new Date("2026-12-03"),
        _max: { value: 186 },
        _min: { value: 186 },
        _sum: { value: 186 },
        _count: { _all: 1 },
      },
    ]);

    const report = await getMtdReport(
      userId,
      "2026-12-03"
    );

    expect(report.summary).toEqual({
      highest: 186,
      lowest: 100,
      average: 142.3,
      count: 3,
    });

    expect(report.trend).toEqual([
      {
        date: "2026-12-01",
        average: 120.5,
        count: 2,
      },
      {
        date: "2026-12-02",
        average: null,
        count: 0,
      },
      {
        date: "2026-12-03",
        average: 186,
        count: 1,
      },
    ]);

    expect(prisma.reading.groupBy).toHaveBeenCalledTimes(1);

    expect(prisma.reading.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        by: ["date"],
        where: {
          userId,
          date: {
            gte: new Date("2026-12-01"),
            lte: new Date("2026-12-03"),
          },
        },
      })
    );
  });

  it("includes all 29 days of February in a leap year", async () => {
    prisma.reading.groupBy.mockResolvedValue([]);

    const report = await getMonthlyReport(
      userId,
      "2024-03-15"
    );

    expect(report.trend).toHaveLength(29);
    expect(report.trend[0].date).toBe("2024-02-01");
    expect(report.trend[28].date).toBe("2024-02-29");
  });

  it("handles January to December year transitions", async () => {
    prisma.reading.groupBy.mockResolvedValue([]);

    const report = await getMonthlyReport(
      userId,
      "2026-01-15"
    );

    expect(report.trend).toHaveLength(31);
    expect(report.trend[0].date).toBe("2025-12-01");
    expect(report.trend[30].date).toBe("2025-12-31");
  });

  it("returns null averages for periods without readings", async () => {
    prisma.reading.groupBy.mockResolvedValue([]);

    const report = await getMtdReport(
      userId,
      "2026-12-05"
    );

    expect(report.summary).toEqual({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });

    expect(report.trend).toHaveLength(5);

    expect(
      report.trend.every(
        (day) => day.average === null && day.count === 0
      )
    ).toBe(true);
  });
});