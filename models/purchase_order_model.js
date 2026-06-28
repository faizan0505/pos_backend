const mongoose = require("mongoose");
const { PAYMENT_STATUS, PO_FULFILLMENT_STATUS } = require("../constants");

const purchaseOrderItemSchema = new mongoose.Schema(
  {
    poId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "purchase_orders",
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
    receivedQuantity: {
      type: Number,
      default: 0,
    },
    purchasePrice: {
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

const purchaseOrderSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "vendors",
      required: [true, "Vendor is required"],
    },
    vendorPhone: {
      type: String,
      trim: true,
    },
    alternateNumber: {
      type: String,
      trim: true,
    },
    poNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    orderDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["pending", "received", "cancelled"],
      default: "pending",
    },
    totalAmount: {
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
    fulfillmentStatus: {
      type: String,
      enum: Object.values(PO_FULFILLMENT_STATUS),
      default: PO_FULFILLMENT_STATUS.PENDING,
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

// purchaseOrderSchema.index({ vendorId: 1 });
// purchaseOrderSchema.index({ poNumber: 1 });
// purchaseOrderSchema.index({ status: 1 });
// purchaseOrderSchema.index({ isDeleted: 1 });

const PURCHASE_ORDER_MODEL = mongoose.model("purchase_orders", purchaseOrderSchema);
const PURCHASE_ORDER_ITEM_MODEL = mongoose.model("purchase_order_items", purchaseOrderItemSchema);
module.exports = { PURCHASE_ORDER_MODEL, PURCHASE_ORDER_ITEM_MODEL };
