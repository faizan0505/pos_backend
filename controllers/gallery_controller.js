const GALLERY_MODEL = require("../models/gallery_model");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");
const { successResponse } = require("../utils/response");

// GET /api/v1/gallery  — list all media (filter by folder)
const getAll = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { isDeleted: false, isFolder: false };
    if (req.query.folder) filter.folder = req.query.folder;
    if (req.query.search) filter.name = { $regex: req.query.search, $options: "i" };

    const [data, total] = await Promise.all([
      GALLERY_MODEL.find(filter)
        .populate("uploadedBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      GALLERY_MODEL.countDocuments(filter),
    ]);

    return successResponse(res, 200, "Gallery fetched", data, getPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

// GET /api/v1/gallery/folders — list unique folder names
const getFolders = async (req, res, next) => {
  try {
    const folders = await GALLERY_MODEL.distinct("folder", { isDeleted: false, isFolder: false });
    return successResponse(res, 200, "Folders fetched", folders);
  } catch (err) { next(err); }
};

// GET /api/v1/gallery/stats — counts per folder
const getStats = async (req, res, next) => {
  try {
    const stats = await GALLERY_MODEL.aggregate([
      { $match: { isDeleted: false, isFolder: false } },
      { $group: { _id: "$folder", count: { $sum: 1 }, totalSize: { $sum: "$size" } } },
      { $sort: { count: -1 } },
    ]);
    const totalCount = await GALLERY_MODEL.countDocuments({ isDeleted: false, isFolder: false });
    return successResponse(res, 200, "Stats fetched", { folders: stats, total: totalCount });
  } catch (err) { next(err); }
};

// GET /api/v1/gallery/:id
const getById = async (req, res, next) => {
  try {
    const item = await GALLERY_MODEL.findOne({ _id: req.params.id, isDeleted: false }).lean();
    if (!item) return res.status(404).json({ success: false, message: "Media not found" });
    return successResponse(res, 200, "Media fetched", item);
  } catch (err) { next(err); }
};

// DELETE /api/v1/gallery/:id
const remove = async (req, res, next) => {
  try {
    const item = await GALLERY_MODEL.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true },
      { new: true }
    );
    if (!item) return res.status(404).json({ success: false, message: "Media not found" });
    return successResponse(res, 200, "Media deleted");
  } catch (err) { next(err); }
};

module.exports = { getAll, getFolders, getStats, getById, remove };
