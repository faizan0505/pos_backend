const mongoose = require("mongoose");

const rmsSchema = new mongoose.Schema(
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
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "invoices",
      required: [true, "Invoice is required"],
    },
    invoiceNumber: {
      type: String,
      required: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "customers",
    },
    returnQuantity: {
      type: Number,
      required: [true, "Return quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    returnAmount: {
      type: Number,
      required: [true, "Return amount is required"],
      min: 0,
    },
    refundAmount: {
      type: Number,
      default: 0,
    },
    isRefunded: {
      type: Boolean,
      default: false,
    },
    refundedAt: {
      type: Date,
    },
    reason: {
      type: String,
      trim: true,
    },
    processedBy: {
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

// rmsSchema.index({ invoiceId: 1 });
// rmsSchema.index({ customerId: 1 });
// rmsSchema.index({ variantId: 1 });
// rmsSchema.index({ createdAt: -1 });

const RMS_MODEL = mongoose.model("rms", rmsSchema);
module.exports = RMS_MODEL;
