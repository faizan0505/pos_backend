const mongoose = require("mongoose");
const { STATUS } = require("../constants");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    categoryIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "categories",
      required: [true, "Category is required"],
    },
    brandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "brands",
    },
    aisleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "aisle_numbers",
    },
    description: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(STATUS),
      default: STATUS.ACTIVE,
    },
    image: {
      type: String,
    },
    galleryImages: [
      {
        type: String,
      },
    ],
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

// productSchema.index({ categoryId: 1 });
// productSchema.index({ brandId: 1 });
// productSchema.index({ name: "text" });
// productSchema.index({ isDeleted: 1 });

const PRODUCT_MODEL = mongoose.model("products", productSchema);
module.exports = PRODUCT_MODEL;
