const mongoose = require("mongoose");
const { STATUS } = require("../constants");

const variantSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "products",
      required: [true, "Product ID is required"],
    },
    name: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
    },
    galleryImages: [
      {
        type: String,
      },
    ],
    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    barcode: {
      type: String,
      unique: true,
      trim: true,
      sparse: true,
    },
    purchasePrice: {
      type: Number,
      required: [true, "Purchase price is required"],
      min: [0, "Price cannot be negative"],
    },
    sellingPrice: {
      type: Number,
      required: [true, "Selling price is required"],
      min: [0, "Price cannot be negative"],
    },
    taxPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    unit: {
      type: String,
      trim: true,
      default: "pcs",
    },
    currentStock: {
      type: Number,
      default: 0,
    },
    minimumStock: {
      type: Number,
      default: 5,
    },
    status: {
      type: String,
      enum: Object.values(STATUS),
      default: STATUS.ACTIVE,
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

// variantSchema.index({ productId: 1 });
// variantSchema.index({ sku: 1, unique: true });
// variantSchema.index({ barcode: 1, unique: true, sparse: true });
// variantSchema.index({ isDeleted: 1 });

const VARIANT_MODEL = mongoose.model("variants", variantSchema);
module.exports = VARIANT_MODEL;
