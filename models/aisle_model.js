const mongoose = require("mongoose");
const { STATUS } = require("../constants");

const aisleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Aisle name is required"],
      trim: true,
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

// aisleSchema.index({ name: 1 });
// aisleSchema.index({ isDeleted: 1 });

const AISLE_MODEL = mongoose.model("aisle_numbers", aisleSchema);
module.exports = AISLE_MODEL;
