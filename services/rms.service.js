const RMS_MODEL = require("../models/rms_model");
const INVOICE_MODEL = require("../models/invoice_model");
const VARIANT_MODEL = require("../models/variant_model");
const CUSTOMER_MODEL = require("../models/customer_model");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");

const createReturn = async (body, userId) => {
  const invoice = await INVOICE_MODEL.findOne({ _id: body.invoiceId, isDeleted: false });
  if (!invoice) throw { statusCode: 404, message: "Invoice not found", isOperational: true };

  // Find the item in the invoice
  const invoiceItem = invoice.items.find(
    (i) => String(i.variantId) === String(body.variantId)
  );
  if (!invoiceItem) throw { statusCode: 400, message: "Item not found in the invoice", isOperational: true };
  if (body.returnQuantity > invoiceItem.quantity) {
    throw { statusCode: 400, message: "Return quantity exceeds sold quantity", isOperational: true };
  }

  const returnAmount = invoiceItem.price * body.returnQuantity;

  // Restore stock
  await VARIANT_MODEL.findByIdAndUpdate(body.variantId, { $inc: { currentStock: body.returnQuantity } });

  const rms = await RMS_MODEL.create({
    ...body,
    invoiceNumber: invoice.invoiceNumber,
    customerId: invoice.customerId,
    returnAmount,
    processedBy: userId,
  });

  // Update customer extra amount if refunded
  if (body.refundAmount && invoice.customerId) {
    await CUSTOMER_MODEL.findByIdAndUpdate(invoice.customerId, { $inc: { extraAmount: body.refundAmount } });
  }

  return rms;
};

const getAllReturns = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.customerId) filter.customerId = query.customerId;
  if (query.invoiceId) filter.invoiceId = query.invoiceId;

  const [data, total] = await Promise.all([
    RMS_MODEL.find(filter)
      .populate("productId", "name")
      .populate("variantId", "sku barcode")
      .populate("invoiceId", "invoiceNumber")
      .populate("customerId", "name mobile")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RMS_MODEL.countDocuments(filter),
  ]);
  return { data, meta: getPaginationMeta(total, page, limit) };
};

const processRefund = async (id) => {
  const rms = await RMS_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false, isRefunded: false },
    { isRefunded: true, refundedAt: new Date() },
    { new: true }
  );
  if (!rms) throw { statusCode: 404, message: "Return not found or already refunded", isOperational: true };
  return rms;
};

module.exports = { createReturn, getAllReturns, processRefund };
