const BRAND_MODEL = require("../models/brand_model");
const { generateSlug, parsePagination, getPaginationMeta } = require("../utils/helpers");

const getAllBrands = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.status) filter.status = query.status;
  if (query.search) filter.name = { $regex: query.search, $options: "i" };

  const [data, total] = await Promise.all([
    BRAND_MODEL.find(filter)
      .populate("created_by", "name")
      .populate("last_updated_by", "name")
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    BRAND_MODEL.countDocuments(filter),
  ]);
  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getBrandById = async (id) => {
  const brand = await BRAND_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("created_by", "name")
    .populate("last_updated_by", "name")
    .lean();
  if (!brand) throw { statusCode: 404, message: "Brand not found", isOperational: true };
  return brand;
};

const createBrand = async (body) => {
  body.slug = generateSlug(body.name);
  const existing = await BRAND_MODEL.findOne({ slug: body.slug });
  if (existing) throw { statusCode: 409, message: "Brand with this name already exists", isOperational: true };
  return await BRAND_MODEL.create(body);
};

const updateBrand = async (id, body) => {
  if (body.name) body.slug = generateSlug(body.name);
  const brand = await BRAND_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: body },
    { new: true }
  );
  if (!brand) throw { statusCode: 404, message: "Brand not found", isOperational: true };
  return brand;
};

const deleteBrand = async (id) => {
  const brand = await BRAND_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!brand) throw { statusCode: 404, message: "Brand not found", isOperational: true };
};

module.exports = { getAllBrands, getBrandById, createBrand, updateBrand, deleteBrand };
