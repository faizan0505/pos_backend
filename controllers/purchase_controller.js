const purchaseService = require("../services/purchase.service");
const { successResponse } = require("../utils/response");

// ─── Purchase Orders ─────────────────────────────────────────────────────────
const getAllPOs = async (req, res, next) => {
  try {
    const result = await purchaseService.getAllPOs(req.query);
    return successResponse(res, 200, "Purchase orders fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getPOById = async (req, res, next) => {
  try {
    const po = await purchaseService.getPOById(req.params.id);
    return successResponse(res, 200, "Purchase order fetched", po);
  } catch (err) { next(err); }
};

const createPO = async (req, res, next) => {
  try {
    const po = await purchaseService.createPO(req.body);
    return successResponse(res, 201, "Purchase order created", po);
  } catch (err) { next(err); }
};

const updatePO = async (req, res, next) => {
  try {
    const po = await purchaseService.updatePO(req.params.id, req.body);
    return successResponse(res, 200, "Purchase order updated", po);
  } catch (err) { next(err); }
};

const deletePO = async (req, res, next) => {
  try {
    await purchaseService.deletePO(req.params.id);
    return successResponse(res, 200, "Purchase order deleted");
  } catch (err) { next(err); }
};

// ─── Purchase Receipts ────────────────────────────────────────────────────────
const getAllPRs = async (req, res, next) => {
  try {
    const result = await purchaseService.getAllPRs(req.query);
    return successResponse(res, 200, "Purchase receipts fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getPRById = async (req, res, next) => {
  try {
    const pr = await purchaseService.getPRById(req.params.id);
    return successResponse(res, 200, "Purchase receipt fetched", pr);
  } catch (err) { next(err); }
};

const createPR = async (req, res, next) => {
  try {
    const pr = await purchaseService.createPR(req.body);
    return successResponse(res, 201, "Purchase receipt created", pr);
  } catch (err) { next(err); }
};

// ─── Disbursements ────────────────────────────────────────────────────────────
const getAllDisbursements = async (req, res, next) => {
  try {
    const result = await purchaseService.getAllDisbursements(req.query);
    return successResponse(res, 200, "Disbursements fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const createDisbursement = async (req, res, next) => {
  try {
    const result = await purchaseService.createDisbursement(req.body);
    return successResponse(res, 201, "Disbursement created", result);
  } catch (err) { next(err); }
};

// ─── Vendor Balance ────────────────────────────────────────────────────────────
const getVendorBalance = async (req, res, next) => {
  try {
    const result = await purchaseService.getVendorBalance(req.params.vendorId);
    return successResponse(res, 200, "Vendor balance fetched", result);
  } catch (err) { next(err); }
};

module.exports = {
  getAllPOs, getPOById, createPO, updatePO, deletePO,
  getAllPRs, getPRById, createPR,
  getAllDisbursements, createDisbursement,
  getVendorBalance,
};
