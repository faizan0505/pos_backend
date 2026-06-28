const mongoose = require("mongoose");
const { ADJUSTMENT_TYPE } = require("../constants");

const productAdjustmentSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "products",
      required: [true, "Product is required"],
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "variants",
      required: [true, "Variant is required"],
    },
    adjustmentType: {
      type: String,
      enum: Object.values(ADJUSTMENT_TYPE),
      required: [true, "Adjustment type is required"],
    },
    adjustmentQuantity: {
      type: Number,
      required: [true, "Adjustment quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    previousStock: {
      type: Number,
    },
    newStock: {
      type: Number,
    },
    reason: {
      type: String,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
    },
    adjustedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
    last_updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
  },
  { timestamps: true }
);

// productAdjustmentSchema.index({ productId: 1 });
// productAdjustmentSchema.index({ variantId: 1 });
// productAdjustmentSchema.index({ createdAt: -1 });

const PRODUCT_ADJUSTMENT_MODEL = mongoose.model("product_adjustments", productAdjustmentSchema);
module.exports = PRODUCT_ADJUSTMENT_MODEL;
