const mongoose = require("mongoose");
const { PAYMENT_METHODS } = require("../constants");

const disbursementSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "vendors",
      required: [true, "Vendor is required"],
    },
    prId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "purchase_receipts",
    },
    poId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "purchase_orders",
    },
    prNumber: {
      type: String,
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: [true, "Payment method is required"],
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    transactionReference: {
      type: String,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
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

// disbursementSchema.index({ vendorId: 1 });
// disbursementSchema.index({ prId: 1 });
// disbursementSchema.index({ paymentDate: -1 });

const DISBURSEMENT_MODEL = mongoose.model("disbursements", disbursementSchema);
module.exports = DISBURSEMENT_MODEL;
