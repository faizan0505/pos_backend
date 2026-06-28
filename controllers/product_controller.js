const productService = require("../services/product.service");
const { successResponse } = require("../utils/response");

// ─── Products ────────────────────────────────────────────────────────────────
const getAll = async (req, res, next) => {
  try {
    const result = await productService.getAllProducts(req.query);
    return successResponse(res, 200, "Products fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getStats = async (req, res, next) => {
  try {
    const stats = await productService.getProductStats();
    return successResponse(res, 200, "Product stats fetched", stats);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const product = await productService.getProductById(req.params.id);
    return successResponse(res, 200, "Product fetched", product);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const product = await productService.createProduct({ ...req.body, created_by: req.user._id, last_updated_by: req.user._id });
    return successResponse(res, 201, "Product created successfully", product);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const product = await productService.updateProduct(req.params.id, { ...req.body, last_updated_by: req.user._id });
    return successResponse(res, 200, "Product updated successfully", product);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await productService.deleteProduct(req.params.id);
    return successResponse(res, 200, "Product deleted successfully");
  } catch (err) { next(err); }
};

// ─── Variants ────────────────────────────────────────────────────────────────
const getAllVariants = async (req, res, next) => {
  try {
    const result = await productService.getAllVariants(req.params.productId, req.query);
    return successResponse(res, 200, "Variants fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getVariantById = async (req, res, next) => {
  try {
    const variant = await productService.getVariantById(req.params.id);
    return successResponse(res, 200, "Variant fetched", variant);
  } catch (err) { next(err); }
};

const createVariant = async (req, res, next) => {
  try {
    const variant = await productService.createVariant(req.body);
    return successResponse(res, 201, "Variant created successfully", variant);
  } catch (err) { next(err); }
};

const updateVariant = async (req, res, next) => {
  try {
    const variant = await productService.updateVariant(req.params.id, req.body);
    return successResponse(res, 200, "Variant updated successfully", variant);
  } catch (err) { next(err); }
};

const removeVariant = async (req, res, next) => {
  try {
    await productService.deleteVariant(req.params.id);
    return successResponse(res, 200, "Variant deleted successfully");
  } catch (err) { next(err); }
};

const searchByBarcode = async (req, res, next) => {
  try {
    const variant = await productService.searchByBarcode(req.query.barcode);
    return successResponse(res, 200, "Product found", variant);
  } catch (err) { next(err); }
};

module.exports = {
  getAll, getStats, getById, create, update, remove,
  getAllVariants, getVariantById, createVariant, updateVariant, removeVariant, searchByBarcode,
};
