import * as readingService from "../services/reading.service.js";

export const create = async (req, res) => {
  const reading = await readingService.createReading(
    req.user.id,
    req.body
  );

  res.status(201).json({
    success: true,
    data: reading,
  });
};

export const list = async (req, res) => {
  const result = await readingService.getPaginatedReadings(
    req.user.id,
    req.validatedQuery
  );

  res.status(200).json({
    success: true,
    ...result,
  });
};

export const getById = async (req, res) => {
  const reading = await readingService.getReadingById(
    req.user.id,
    req.params.id
  );

  res.status(200).json({
    success: true,
    data: reading,
  });
};

export const update = async (req, res) => {
  const reading = await readingService.updateReading(
    req.user.id,
    req.params.id,
    req.body
  );

  res.status(200).json({
    success: true,
    data: reading,
  });
};

export const remove = async (req, res) => {
  await readingService.deleteReading(
    req.user.id,
    req.params.id
  );

  res.status(204).send();
};