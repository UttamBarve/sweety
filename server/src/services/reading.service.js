import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

import {
  toDatabaseDate,
  formatDate,
} from "../utils/date.js";

const readingFields = {
  id: true,
  date: true,
  slot: true,
  value: true,
};

const slotLabels = {
  MORNING: "morning",
  AFTER_BREAKFAST: "after breakfast",
  AFTER_LUNCH: "after lunch",
  AFTER_DINNER: "after dinner",
};

const slotOrder = Object.keys(slotLabels);

const dailyLimitError = () =>
  new AppError(
    "You can add only 4 readings per day.",
    409
  );

const duplicateSlotError = (slot) => {
  const label = slotLabels[slot];
  const article = slot === "MORNING" ? "a" : "an";

  return new AppError(
    `You already have ${article} ${label} reading for this date.`,
    409
  );
};

const readingNotFoundError = () =>
  new AppError("Reading not found.", 404);

const serializeReading = (reading) => ({
  ...reading,
  date: formatDate(reading.date),
});

const countDailyReadings = async (userId, date, excludeId) => {
  return prisma.reading.count({
    where: {
      userId,
      date,
      ...(excludeId && {
        id: { not: excludeId },
      }),
    },
  });
};

const enforceDailyLimit = async (userId, date, excludeId) => {
  const count = await countDailyReadings(
    userId,
    date,
    excludeId
  );

  if (count >= 4) {
    throw dailyLimitError();
  }
};

const findOwnedReading = async (userId, id) => {
  try {
    const reading = await prisma.reading.findFirst({
      where: {
        id,
        userId,
      },
      select: readingFields,
    });

    if (!reading) {
      throw readingNotFoundError();
    }

    return reading;
  } catch (error) {
    if (error.code === "P2023") {
      throw readingNotFoundError();
    }

    throw error;
  }
};

const handleReadingConflict = async (
  error,
  userId,
  date,
  slot,
  excludeId
) => {
  if (error.code === "P2002") {
    await enforceDailyLimit(userId, date, excludeId);

    throw duplicateSlotError(slot);
  }

  if (
    error.code === "P2025" ||
    error.code === "P2023"
  ) {
    throw readingNotFoundError();
  }

  throw error;
};

// CREATE READING
export const createReading = async (userId, data) => {
  const date = toDatabaseDate(data.date);

  await enforceDailyLimit(userId, date);

  try {
    const reading = await prisma.reading.create({
      data: {
        userId,
        date,
        slot: data.slot,
        value: data.value,
      },
      select: readingFields,
    });

    return serializeReading(reading);
  } catch (error) {
    await handleReadingConflict(
      error,
      userId,
      date,
      data.slot
    );
  }
};

// Builds user-specific date filters.
const buildReadingWhere = (userId, filters = {}) => {
  const where = { userId };

  if (filters.date) {
    where.date = toDatabaseDate(filters.date);
  }

  if (filters.startDate && filters.endDate) {
    where.date = {
      gte: toDatabaseDate(filters.startDate),
      lte: toDatabaseDate(filters.endDate),
    };
  }

  return where;
};

// GET ALL READINGS — used internally by reports.
export const getReadings = async (userId, filters = {}) => {
  const readings = await prisma.reading.findMany({
    where: buildReadingWhere(userId, filters),
    select: readingFields,
    orderBy: {
      date: "desc",
    },
  });

  readings.sort((a, b) => {
    const dateDifference =
      b.date.getTime() - a.date.getTime();

    if (dateDifference !== 0) {
      return dateDifference;
    }

    return (
      slotOrder.indexOf(a.slot) -
      slotOrder.indexOf(b.slot)
    );
  });

  return readings.map(serializeReading);
};

// GET PAGINATED READINGS — used by reading history.
export const getPaginatedReadings = async (
  userId,
  filters = {}
) => {
  const {
    page = 1,
    limit = 20,
  } = filters;

  const where = buildReadingWhere(userId, filters);

  return prisma.$transaction(
    async (tx) => {
      const total = await tx.reading.count({ where });

      const totalPages = Math.ceil(total / limit);

      const readings =
        totalPages > 0 && page <= totalPages
          ? await tx.reading.findMany({
              where,
              select: readingFields,

              orderBy: [
                { date: "desc" },
                { slot: "asc" },
              ],

              skip: (page - 1) * limit,
              take: limit,
            })
          : [];

      return {
        data: readings.map(serializeReading),

        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      };
    },
    {
      isolationLevel: "RepeatableRead",
    }
  );
};
// GET SINGLE READING
export const getReadingById = async (userId, id) => {
  const reading = await findOwnedReading(userId, id);

  return serializeReading(reading);
};

// UPDATE READING
export const updateReading = async (userId, id, data) => {
  await findOwnedReading(userId, id);

  const date = toDatabaseDate(data.date);

  await enforceDailyLimit(userId, date, id);

  try {
    const reading = await prisma.reading.update({
      where: {
        id,
        userId,
      },
      data: {
        date,
        slot: data.slot,
        value: data.value,
      },
      select: readingFields,
    });

    return serializeReading(reading);
  } catch (error) {
    await handleReadingConflict(
      error,
      userId,
      date,
      data.slot,
      id
    );
  }
};

// DELETE READING
export const deleteReading = async (userId, id) => {
  try {
    const result = await prisma.reading.deleteMany({
      where: {
        id,
        userId,
      },
    });

    if (result.count === 0) {
      throw readingNotFoundError();
    }
  } catch (error) {
    if (error.code === "P2023") {
      throw readingNotFoundError();
    }

    throw error;
  }
};