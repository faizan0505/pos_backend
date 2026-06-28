const vendorService = require("../services/vendor.service");
const { successResponse } = require("../utils/response");

const getAll = async (req, res, next) => {
  try {
    const result = await vendorService.getAllVendors(req.query);
    return successResponse(res, 200, "Vendors fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const vendor = await vendorService.getVendorById(req.params.id);
    return successResponse(res, 200, "Vendor fetched", vendor);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const vendor = await vendorService.createVendor({ ...req.body, created_by: req.user._id, last_updated_by: req.user._id });
    return successResponse(res, 201, "Vendor created successfully", vendor);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const vendor = await vendorService.updateVendor(req.params.id, { ...req.body, last_updated_by: req.user._id });
    return successResponse(res, 200, "Vendor updated successfully", vendor);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await vendorService.deleteVendor(req.params.id);
    return successResponse(res, 200, "Vendor deleted successfully");
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
