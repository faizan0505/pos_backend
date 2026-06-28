const categoryService = require("../services/category.service");
const { successResponse } = require("../utils/response");

const getAll = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories(req.query);
    return successResponse(res, 200, "Categories fetched", categories);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const category = await categoryService.getCategoryById(req.params.id);
    return successResponse(res, 200, "Category fetched", category);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const category = await categoryService.createCategory({ ...req.body, created_by: req.user._id, last_updated_by: req.user._id });
    return successResponse(res, 201, "Category created successfully", category);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const category = await categoryService.updateCategory(req.params.id, { ...req.body, last_updated_by: req.user._id });
    return successResponse(res, 200, "Category updated successfully", category);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await categoryService.deleteCategory(req.params.id);
    return successResponse(res, 200, "Category deleted successfully");
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
