const mongoose = require("mongoose");
const { STATUS } = require("../constants");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    image: {
      type: String,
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
    isParentCategory: {
      type: Boolean,
      default: true,
    },
    parentCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "categories",
      default: null,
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

// categorySchema.index({ slug: 1 });
// categorySchema.index({ parentCategoryId: 1 });
// categorySchema.index({ isDeleted: 1 });
// categorySchema.index({ name: "text" });

const CATEGORY_MODEL = mongoose.model("categories", categorySchema);
module.exports = CATEGORY_MODEL;
