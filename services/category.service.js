const CATEGORY_MODEL = require("../models/category_model");
const { generateSlug } = require("../utils/helpers");

const buildCategoryTree = (categories, parentId = null) => {
  return categories
    .filter((cat) => {
      if (parentId === null) return cat.isParentCategory === true;
      return String(cat.parentCategoryId) === String(parentId);
    })
    .map((cat) => ({
      ...cat,
      children: buildCategoryTree(categories, cat._id),
    }));
};

const getAllCategories = async (query) => {
  const filter = { isDeleted: false };
  if (query.status) filter.status = query.status;

  const categories = await CATEGORY_MODEL.find(filter)
    .populate("created_by", "name")
    .populate("last_updated_by", "name")
    .lean();

  if (query.tree === "true") {
    return buildCategoryTree(categories);
  }
  return categories;
};

const getCategoryById = async (id) => {
  const category = await CATEGORY_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("parentCategoryId", "name slug")
    .populate("created_by", "name")
    .populate("last_updated_by", "name")
    .lean();
  if (!category) throw { statusCode: 404, message: "Category not found", isOperational: true };
  return category;
};

const createCategory = async (body) => {
  const slug = generateSlug(body.name);
  const existing = await CATEGORY_MODEL.findOne({ slug });
  if (existing) throw { statusCode: 409, message: "Category with this name already exists", isOperational: true };

  if (!body.isParentCategory && !body.parentCategoryId) {
    throw { statusCode: 400, message: "parentCategoryId is required for subcategory", isOperational: true };
  }

  const category = await CATEGORY_MODEL.create({ ...body, slug });
  return category;
};

const updateCategory = async (id, body) => {
  if (body.name) {
    body.slug = generateSlug(body.name);
  }
  const category = await CATEGORY_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: body },
    { new: true, runValidators: true }
  );
  if (!category) throw { statusCode: 404, message: "Category not found", isOperational: true };
  return category;
};

const deleteCategory = async (id) => {
  const category = await CATEGORY_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!category) throw { statusCode: 404, message: "Category not found", isOperational: true };

  // Recursively soft-delete children
  const deleteChildren = async (parentId) => {
    const children = await CATEGORY_MODEL.find({ parentCategoryId: parentId, isDeleted: false });
    for (const child of children) {
      await CATEGORY_MODEL.updateOne({ _id: child._id }, { isDeleted: true });
      await deleteChildren(child._id);
    }
  };
  await deleteChildren(id);
};

module.exports = { getAllCategories, getCategoryById, createCategory, updateCategory, deleteCategory };
