import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

import {
  toDatabaseDate,
  formatDate,
} from "../utils/date.js";

import { getReadings } from "./reading.service.js";

// Calculates an average rounded to one decimal place.
const calculateAverage = (total, count) => {
  if (count === 0) {
    return null;
  }

  return Math.round((total * 10) / count) / 10;
};

// Calculates statistics from individual readings.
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

// Uses database aggregation for date-range reports.
const aggregateReadings = async (
  userId,
  startDate,
  endDate
) => {
  const result = await prisma.reading.aggregate({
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
  });

  const count = result._count._all;

  return {
    highest: result._max.value,
    lowest: result._min.value,

    average: calculateAverage(
      result._sum.value ?? 0,
      count
    ),

    count,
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

  const summary = await aggregateReadings(
    userId,
    startDate,
    endDate
  );

  return {
    type: "mtd",
    startDate,
    endDate,
    summary,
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

  const summary = await aggregateReadings(
    userId,
    startDate,
    endDate
  );

  return {
    type: "monthly",
    startDate,
    endDate,
    summary,
  };
};