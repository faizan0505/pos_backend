const Joi = require("joi");

const poItemSchema = Joi.object({
  productId: Joi.string().hex().length(24).required(),
  variantId: Joi.string().hex().length(24).required(),
  quantity: Joi.number().min(1).required(),
  purchasePrice: Joi.number().min(0).required(),
});

const createPurchaseOrderSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).required(),
  vendorPhone: Joi.string().optional().allow(""),
  alternateNumber: Joi.string().optional().allow(""),
  orderDate: Joi.date().optional(),
  items: Joi.array().items(poItemSchema).min(1).required(),
  note: Joi.string().optional().allow(""),
});

const updatePurchaseOrderSchema = Joi.object({
  vendorPhone: Joi.string().allow(""),
  alternateNumber: Joi.string().allow(""),
  status: Joi.string().valid("pending", "received", "cancelled"),
  paidAmount: Joi.number().min(0),
  note: Joi.string().allow(""),
});

const prItemSchema = Joi.object({
  productId: Joi.string().hex().length(24).required(),
  variantId: Joi.string().hex().length(24).required(),
  quantity: Joi.number().min(1).required(),
  receivedPrice: Joi.number().min(0).required(),
});

const createPurchaseReceiptSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).required(),
  poId: Joi.string().hex().length(24).optional().allow("", null),
  vendorPhone: Joi.string().optional().allow(""),
  alternateNumber: Joi.string().optional().allow(""),
  receivedDate: Joi.date().optional(),
  items: Joi.array().items(prItemSchema).min(1).required(),
  discount: Joi.number().min(0).default(0),
  discountType: Joi.string().valid("flat", "percentage").default("flat"),
  freightCharges: Joi.number().min(0).default(0),
  paidAmount: Joi.number().min(0).default(0),
  appliedAdvance: Joi.number().min(0).optional().default(0),
  paymentMethod: Joi.string()
    .uppercase()
    .valid("CASH", "CARD", "UPI", "BANK_TRANSFER")
    .default("CASH"),
  note: Joi.string().optional().allow(""),
});

const createDisbursementSchema = Joi.object({
  vendorId: Joi.string().hex().length(24).required(),
  amount: Joi.number().min(0.01).required(),
  paymentMethod: Joi.string()
    .uppercase()
    .valid("CASH", "CARD", "UPI", "BANK_TRANSFER")
    .required(),
  paymentDate: Joi.date().optional(),
  transactionReference: Joi.string().optional().allow(""),
  note: Joi.string().optional().allow(""),
});

module.exports = {
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  createPurchaseReceiptSchema,
  createDisbursementSchema,
};
