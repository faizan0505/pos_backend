const AISLE_MODEL = require("../models/aisle_model");
const { successResponse } = require("../utils/response");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");

const getAll = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { isDeleted: false };
    if (req.query.status) filter.status = req.query.status;

    const [data, total] = await Promise.all([
      AISLE_MODEL.find(filter)
        .populate("created_by", "name")
        .populate("last_updated_by", "name")
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AISLE_MODEL.countDocuments(filter),
    ]);
    return successResponse(res, 200, "Aisles fetched", data, getPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const aisle = await AISLE_MODEL.findOne({ _id: req.params.id, isDeleted: false })
      .populate("created_by", "name")
      .populate("last_updated_by", "name")
      .lean();
    if (!aisle) return res.status(404).json({ success: false, message: "Aisle not found" });
    return successResponse(res, 200, "Aisle fetched", aisle);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const aisle = await AISLE_MODEL.create({ ...req.body, created_by: req.user._id, last_updated_by: req.user._id });
    return successResponse(res, 201, "Aisle created successfully", aisle);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const aisle = await AISLE_MODEL.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { $set: { ...req.body, last_updated_by: req.user._id } },
      { new: true }
    );
    if (!aisle) return res.status(404).json({ success: false, message: "Aisle not found" });
    return successResponse(res, 200, "Aisle updated successfully", aisle);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const aisle = await AISLE_MODEL.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true },
      { new: true }
    );
    if (!aisle) return res.status(404).json({ success: false, message: "Aisle not found" });
    return successResponse(res, 200, "Aisle deleted successfully");
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
