const mongoose = require("mongoose");
const { PAYMENT_STATUS, DISCOUNT_TYPE } = require("../constants");

const purchaseReceiptItemSchema = new mongoose.Schema(
  {
    prId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "purchase_receipts",
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "products",
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "variants",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
    },
    receivedPrice: {
      type: Number,
      required: true,
      min: 0,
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

const purchaseReceiptSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "vendors",
      required: [true, "Vendor is required"],
    },
    poId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "purchase_orders",
    },
    vendorPhone: {
      type: String,
      trim: true,
    },
    alternateNumber: {
      type: String,
      trim: true,
    },
    prNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    receivedDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["pending", "received", "cancelled"],
      default: "received",
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    freightCharges: {
      type: Number,
      default: 0,
    },
    discountType: {
      type: String,
      enum: Object.values(DISCOUNT_TYPE),
      default: DISCOUNT_TYPE.FLAT,
    },
    grandTotal: {
      type: Number,
      default: 0,
    },
    paidAmount: {
      type: Number,
      default: 0,
    },
    remainingAmount: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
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

// purchaseReceiptSchema.index({ vendorId: 1 });
// purchaseReceiptSchema.index({ prNumber: 1 });
// purchaseReceiptSchema.index({ poId: 1 });
// purchaseReceiptSchema.index({ isDeleted: 1 });

const PURCHASE_RECEIPT_MODEL = mongoose.model("purchase_receipts", purchaseReceiptSchema);
const PURCHASE_RECEIPT_ITEM_MODEL = mongoose.model("purchase_receipt_items", purchaseReceiptItemSchema);
module.exports = { PURCHASE_RECEIPT_MODEL, PURCHASE_RECEIPT_ITEM_MODEL };
