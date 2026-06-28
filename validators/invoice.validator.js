const Joi = require("joi");

const invoiceItemSchema = Joi.object({
  productId: Joi.string().hex().length(24).required(),
  variantId: Joi.string().hex().length(24).required(),
  quantity: Joi.number().min(1).required(),
  price: Joi.number().min(0).required(),
  taxPercent: Joi.number().min(0).max(100).default(0),
  discount: Joi.number().min(0).default(0),
  discountType: Joi.string().valid("flat", "percentage").default("flat"),
});

const createInvoiceSchema = Joi.object({
  customerId: Joi.string().hex().length(24).optional().allow("", null),
  invoiceDate: Joi.date().optional(),
  items: Joi.array().items(invoiceItemSchema).min(1).required(),
  discountAmount: Joi.number().min(0).default(0),
  discountType: Joi.string().valid("flat", "percentage").default("flat"),
  paidAmount: Joi.number().min(0).default(0),
  note: Joi.string().optional().allow(""),
});

const createPaymentSchema = Joi.object({
  invoiceId: Joi.string().hex().length(24).required(),
  amount: Joi.number().min(0.01).required(),
  paymentMethod: Joi.string().valid("CASH", "CARD", "UPI", "BANK_TRANSFER").required(),
  paymentDate: Joi.date().optional(),
  transactionReference: Joi.string().optional().allow(""),
  note: Joi.string().optional().allow(""),
});

module.exports = { createInvoiceSchema, createPaymentSchema };
