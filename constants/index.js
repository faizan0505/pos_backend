const ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  USER: "user",
};

const STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
};

const PAYMENT_STATUS = {
  PENDING: "pending",
  PARTIAL_PAID: "partialPaid",
  PAID: "paid",
};

const PAYMENT_METHODS = {
  CASH: "CASH",
  CARD: "CARD",
  UPI: "UPI",
  BANK_TRANSFER: "BANK_TRANSFER",
};

const DISCOUNT_TYPE = {
  FLAT: "flat",
  PERCENTAGE: "percentage",
};

const PO_FULFILLMENT_STATUS = {
  PENDING: "pending",
  PARTIAL: "partial",
  FULFILLED: "fulfilled",
};

const ADJUSTMENT_TYPE = {
  ADD: "add",
  DEDUCT: "deduct",
};

const NOTIFICATION_TYPES = {
  LOW_STOCK: "LOW_STOCK",
  PAYMENT_DUE: "PAYMENT_DUE",
  PURCHASE_RECEIVED: "PURCHASE_RECEIVED",
  SALE_COMPLETED: "SALE_COMPLETED",
};

module.exports = {
  ROLES,
  STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHODS,
  DISCOUNT_TYPE,
  PO_FULFILLMENT_STATUS,
  ADJUSTMENT_TYPE,
  NOTIFICATION_TYPES,
};
