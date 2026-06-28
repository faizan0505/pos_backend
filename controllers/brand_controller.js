const brandService = require("../services/brand.service");
const { successResponse } = require("../utils/response");

const getAll = async (req, res, next) => {
  try {
    const result = await brandService.getAllBrands(req.query);
    return successResponse(res, 200, "Brands fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const brand = await brandService.getBrandById(req.params.id);
    return successResponse(res, 200, "Brand fetched", brand);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const brand = await brandService.createBrand({ ...req.body, created_by: req.user._id, last_updated_by: req.user._id });
    return successResponse(res, 201, "Brand created successfully", brand);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const brand = await brandService.updateBrand(req.params.id, { ...req.body, last_updated_by: req.user._id });
    return successResponse(res, 200, "Brand updated successfully", brand);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await brandService.deleteBrand(req.params.id);
    return successResponse(res, 200, "Brand deleted successfully");
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
