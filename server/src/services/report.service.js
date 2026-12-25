import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

import {
  toDatabaseDate,
  formatDate,
} from "../utils/date.js";

import { getReadings } from "./reading.service.js";

const calculateAverage = (total, count) => {
  if (count === 0) {
    return null;
  }

  return Math.round((total * 10) / count) / 10;
};

// Statistics for individual readings.
const summarizeReadings = (readings) => {
  const count = readings.length;

  if (count === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    };
  }

  const values = readings.map((reading) => reading.value);

  const total = values.reduce(
    (sum, value) => sum + value,
    0
  );

  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: calculateAverage(total, count),
    count,
  };
};

// Aggregate readings by calendar date.
const aggregateReadings = async (
  userId,
  startDate,
  endDate
) => {
  const rows = await prisma.reading.groupBy({
    by: ["date"],

    where: {
      userId,
      date: {
        gte: toDatabaseDate(startDate),
        lte: toDatabaseDate(endDate),
      },
    },

    _max: {
      value: true,
    },

    _min: {
      value: true,
    },

    _sum: {
      value: true,
    },

    _count: {
      _all: true,
    },

    orderBy: {
      date: "asc",
    },
  });

  const count = rows.reduce(
    (total, row) => total + row._count._all,
    0
  );

  const total = rows.reduce(
    (sum, row) => sum + (row._sum.value ?? 0),
    0
  );

  const summary = {
    highest:
      count > 0
        ? Math.max(...rows.map((row) => row._max.value))
        : null,

    lowest:
      count > 0
        ? Math.min(...rows.map((row) => row._min.value))
        : null,

    average: calculateAverage(total, count),
    count,
  };

  // Index aggregated readings by date.
  const readingsByDate = new Map(
    rows.map((row) => [
      formatDate(row.date),
      {
        average: calculateAverage(
          row._sum.value ?? 0,
          row._count._all
        ),
        count: row._count._all,
      },
    ])
  );

  // Include dates without readings as empty chart points.
  const trend = [];

  const currentDate = toDatabaseDate(startDate);
  const lastDate = toDatabaseDate(endDate);

  while (currentDate <= lastDate) {
    const date = formatDate(currentDate);
    const reading = readingsByDate.get(date);

    trend.push({
      date,
      average: reading?.average ?? null,
      count: reading?.count ?? 0,
    });

    currentDate.setUTCDate(
      currentDate.getUTCDate() + 1
    );
  }

  return {
    summary,
    trend,
  };
};

// DAILY REPORT
export const getDailyReport = async (
  userId,
  selectedDate
) => {
  const readings = await getReadings(userId, {
    date: selectedDate,
  });

  return {
    type: "daily",
    startDate: selectedDate,
    endDate: selectedDate,
    summary: summarizeReadings(readings),
    readings,
  };
};

// MONTH-TO-DATE REPORT
export const getMtdReport = async (
  userId,
  selectedDate
) => {
  const startDate = `${selectedDate.slice(0, 7)}-01`;
  const endDate = selectedDate;

  const { summary, trend } = await aggregateReadings(
    userId,
    startDate,
    endDate
  );

  return {
    type: "mtd",
    startDate,
    endDate,
    summary,
    trend,
  };
};

// PREVIOUS CALENDAR MONTH REPORT
export const getMonthlyReport = async (
  userId,
  selectedDate
) => {
  const currentMonthStart = toDatabaseDate(
    `${selectedDate.slice(0, 7)}-01`
  );

  const previousMonthEnd = new Date(
    currentMonthStart
  );

  previousMonthEnd.setUTCDate(0);

  const previousMonthStart = new Date(
    previousMonthEnd
  );

  previousMonthStart.setUTCDate(1);

  if (previousMonthStart.getUTCFullYear() < 1) {
    throw new AppError(
      "Previous month is outside the supported date range.",
      400
    );
  }

  const startDate = formatDate(previousMonthStart);
  const endDate = formatDate(previousMonthEnd);

  const { summary, trend } = await aggregateReadings(
    userId,
    startDate,
    endDate
  );

  return {
    type: "monthly",
    startDate,
    endDate,
    summary,
    trend,
  };
};