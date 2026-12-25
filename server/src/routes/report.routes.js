import { Router } from "express";

import {
  daily,
  mtd,
  monthly,
} from "../controllers/report.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";

import { validateQuery } from "../middlewares/validate.middleware.js";

import { reportQuerySchema } from "../validators/report.validator.js";

const router = Router();

router.use(authenticate);

router.get(
  "/daily",
  validateQuery(reportQuerySchema),
  daily
);

router.get(
  "/mtd",
  validateQuery(reportQuerySchema),
  mtd
);

router.get(
  "/monthly",
  validateQuery(reportQuerySchema),
  monthly
);

export default router;