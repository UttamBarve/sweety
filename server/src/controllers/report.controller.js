import * as reportService from "../services/report.service.js";

export const daily = async (req, res) => {
  const report = await reportService.getDailyReport(
    req.user.id,
    req.validatedQuery.date
  );

  res.status(200).json({
    success: true,
    data: report,
  });
};

export const mtd = async (req, res) => {
  const report = await reportService.getMtdReport(
    req.user.id,
    req.validatedQuery.date
  );

  res.status(200).json({
    success: true,
    data: report,
  });
};

export const monthly = async (req, res) => {
  const report = await reportService.getMonthlyReport(
    req.user.id,
    req.validatedQuery.date
  );

  res.status(200).json({
    success: true,
    data: report,
  });
};