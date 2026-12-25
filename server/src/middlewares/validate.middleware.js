import { AppError } from "../utils/AppError.js";

export const validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return next(
        new AppError(result.error.issues[0].message, 400)
      );
    }

    req.body = result.data;

    next();
  };
};