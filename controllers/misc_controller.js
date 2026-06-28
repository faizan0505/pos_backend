const adjustmentService = require("../services/adjustment.service");
const rmsService = require("../services/rms.service");
const dashboardService = require("../services/dashboard.service");
const { successResponse } = require("../utils/response");

// ─── Product Adjustments ──────────────────────────────────────────────────────
const createAdjustment = async (req, res, next) => {
  try {
    const adjustment = await adjustmentService.createAdjustment(req.body, req.user.id);
    return successResponse(res, 201, "Stock adjustment done", adjustment);
  } catch (err) { next(err); }
};

const getAllAdjustments = async (req, res, next) => {
  try {
    const result = await adjustmentService.getAllAdjustments(req.query);
    return successResponse(res, 200, "Adjustments fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

// ─── RMS ─────────────────────────────────────────────────────────────────────
const createReturn = async (req, res, next) => {
  try {
    const rms = await rmsService.createReturn(req.body, req.user.id);
    return successResponse(res, 201, "Return created", rms);
  } catch (err) { next(err); }
};

const getAllReturns = async (req, res, next) => {
  try {
    const result = await rmsService.getAllReturns(req.query);
    return successResponse(res, 200, "Returns fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const processRefund = async (req, res, next) => {
  try {
    const rms = await rmsService.processRefund(req.params.id);
    return successResponse(res, 200, "Refund processed", rms);
  } catch (err) { next(err); }
};

// ─── Dashboard ───────────────────────────────────────────────────────────────
const getDashboard = async (req, res, next) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    return successResponse(res, 200, "Dashboard stats fetched", stats);
  } catch (err) { next(err); }
};

const getSalesTrend = async (req, res, next) => {
  try {
    const data = await dashboardService.getSalesTrend(req.query.days || 30);
    return successResponse(res, 200, "Sales trend fetched", data);
  } catch (err) { next(err); }
};

const getTopProducts = async (req, res, next) => {
  try {
    const data = await dashboardService.getTopSellingProducts(req.query.limit || 10);
    return successResponse(res, 200, "Top products fetched", data);
  } catch (err) { next(err); }
};

const getLowStock = async (req, res, next) => {
  try {
    const data = await dashboardService.getLowStockProducts(req.query.limit || 20);
    return successResponse(res, 200, "Low stock products fetched", data);
  } catch (err) { next(err); }
};

module.exports = {
  createAdjustment, getAllAdjustments,
  createReturn, getAllReturns, processRefund,
  getDashboard, getSalesTrend, getTopProducts, getLowStock,
};
