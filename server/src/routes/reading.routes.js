import { Router } from "express";

import {
  create,
  list,
  getById,
  update,
  remove,
} from "../controllers/reading.controller.js";

import {
  readingSchema,
  readingQuerySchema,
} from "../validators/reading.validator.js";

import {
  validateBody,
  validateQuery,
} from "../middlewares/validate.middleware.js";

import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.post("/", validateBody(readingSchema), create);

router.get("/", validateQuery(readingQuerySchema), list);

router.get("/:id", getById);

router.put("/:id", validateBody(readingSchema), update);

router.delete("/:id", remove);

export default router;