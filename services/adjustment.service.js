const PRODUCT_ADJUSTMENT_MODEL = require("../models/product_adjustment_model");
const VARIANT_MODEL = require("../models/variant_model");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");

const createAdjustment = async (body, userId) => {
  const variant = await VARIANT_MODEL.findOne({ _id: body.variantId, isDeleted: false });
  if (!variant) throw { statusCode: 404, message: "Variant not found", isOperational: true };

  const previousStock = variant.currentStock;
  let newStock;

  if (body.adjustmentType === "add") {
    newStock = previousStock + body.adjustmentQuantity;
  } else {
    newStock = previousStock - body.adjustmentQuantity;
    if (newStock < 0) throw { statusCode: 400, message: "Adjustment would result in negative stock", isOperational: true };
  }

  await VARIANT_MODEL.findByIdAndUpdate(body.variantId, { currentStock: newStock });

  const adjustment = await PRODUCT_ADJUSTMENT_MODEL.create({
    ...body,
    previousStock,
    newStock,
    adjustedBy: userId,
  });

  return adjustment;
};

const getAllAdjustments = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.productId) filter.productId = query.productId;
  if (query.variantId) filter.variantId = query.variantId;
  if (query.adjustmentType) filter.adjustmentType = query.adjustmentType;

  const [data, total] = await Promise.all([
    PRODUCT_ADJUSTMENT_MODEL.find(filter)
      .populate("productId", "name")
      .populate("variantId", "sku barcode")
      .populate("adjustedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PRODUCT_ADJUSTMENT_MODEL.countDocuments(filter),
  ]);
  return { data, meta: getPaginationMeta(total, page, limit) };
};

module.exports = { createAdjustment, getAllAdjustments };
