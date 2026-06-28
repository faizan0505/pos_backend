const VENDOR_MODEL = require("../models/vendor_model");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");

const getAllVendors = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.status) {
    filter.status = query.status;
  } else {
    filter.status = "active";
  }

  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: "i" } },
      { mobile: { $regex: query.search, $options: "i" } },
    ];
  }

  const [data, total] = await Promise.all([
    VENDOR_MODEL.find(filter)
      .populate("created_by", "name")
      .populate("last_updated_by", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    VENDOR_MODEL.countDocuments(filter),
  ]);
  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getVendorById = async (id) => {
  const vendor = await VENDOR_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("created_by", "name")
    .populate("last_updated_by", "name")
    .lean();
  if (!vendor) throw { statusCode: 404, message: "Vendor not found", isOperational: true };
  return vendor;
};

const createVendor = async (body) => {
  const vendor = await VENDOR_MODEL.create(body);
  return vendor;
};

const updateVendor = async (id, body) => {
  const vendor = await VENDOR_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: body },
    { new: true, runValidators: true }
  );
  if (!vendor) throw { statusCode: 404, message: "Vendor not found", isOperational: true };
  return vendor;
};

const deleteVendor = async (id) => {
  const vendor = await VENDOR_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!vendor) throw { statusCode: 404, message: "Vendor not found", isOperational: true };
};

module.exports = { getAllVendors, getVendorById, createVendor, updateVendor, deleteVendor };
