const mongoose = require("mongoose");
const INVOICE_MODEL = require("../models/invoice_model");
const PAYMENT_MODEL = require("../models/payment_model");
const VARIANT_MODEL = require("../models/variant_model");
const CUSTOMER_MODEL = require("../models/customer_model");
const { parsePagination, getPaginationMeta, generateInvoiceNumber } = require("../utils/helpers");

// ─── Invoices ─────────────────────────────────────────────────────────────────

const getAllInvoices = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.customerId) filter.customerId = query.customerId;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.fromDate || query.toDate) {
    filter.invoiceDate = {};
    if (query.fromDate) filter.invoiceDate.$gte = new Date(query.fromDate);
    if (query.toDate) filter.invoiceDate.$lte = new Date(query.toDate);
  }

  const [data, total] = await Promise.all([
    INVOICE_MODEL.find(filter)
      .populate("customerId", "name mobile")
      .sort({ invoiceDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    INVOICE_MODEL.countDocuments(filter),
  ]);
  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getInvoiceById = async (id) => {
  const invoice = await INVOICE_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("customerId", "name mobile email address gstNumber")
    .populate("items.productId", "name")
    .populate("items.variantId", "sku barcode unit")
    .lean();
  if (!invoice) throw { statusCode: 404, message: "Invoice not found", isOperational: true };
  return invoice;
};

const createInvoice = async (body) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    // Validate stock and compute item totals
    const computedItems = [];
    let subtotal = 0;
    let taxAmount = 0;

    for (const item of body.items) {
      const variant = await VARIANT_MODEL.findOne({ _id: item.variantId, isDeleted: false }).session(session);
      if (!variant) throw { statusCode: 404, message: `Variant ${item.variantId} not found`, isOperational: true };
      if (variant.currentStock < item.quantity) {
        throw { statusCode: 400, message: `Insufficient stock for ${variant.sku}`, isOperational: true };
      }

      const itemBase = item.price * item.quantity;
      let itemDiscount = 0;
      if (item.discount) {
        itemDiscount = item.discountType === "percentage"
          ? (itemBase * item.discount) / 100
          : item.discount;
      }
      const itemTax = ((itemBase - itemDiscount) * (item.taxPercent || 0)) / 100;
      const itemTotal = itemBase - itemDiscount + itemTax;

      subtotal += itemBase;
      taxAmount += itemTax;
      computedItems.push({ ...item, taxAmount: itemTax, total: itemTotal });
    }

    // Invoice-level discount
    let discountAmount = 0;
    if (body.discountAmount) {
      discountAmount = body.discountType === "percentage"
        ? (subtotal * body.discountAmount) / 100
        : body.discountAmount;
    }

    const grandTotal = subtotal + taxAmount - discountAmount;
    const paidAmount = body.paidAmount || 0;
    const remainingAmount = grandTotal - paidAmount;
    let paymentStatus = "pending";
    if (paidAmount >= grandTotal) paymentStatus = "paid";
    else if (paidAmount > 0) paymentStatus = "partialPaid";

    const count = await INVOICE_MODEL.countDocuments().session(session);
    const invoiceNumber = generateInvoiceNumber("INV", count + 1);

    const [invoice] = await INVOICE_MODEL.create(
      [{
        invoiceNumber, customerId: body.customerId || null, invoiceDate: body.invoiceDate,
        items: computedItems, subtotal, taxAmount, discountAmount, discountType: body.discountType || "flat",
        grandTotal, paidAmount, remainingAmount, paymentStatus, note: body.note,
      }],
      { session }
    );

    // Deduct stock
    for (const item of body.items) {
      await VARIANT_MODEL.findByIdAndUpdate(item.variantId, { $inc: { currentStock: -item.quantity } }, { session });
    }

    // Update customer remaining payment if exists
    if (body.customerId && remainingAmount > 0) {
      await CUSTOMER_MODEL.findByIdAndUpdate(body.customerId, { $inc: { remainingPayment: remainingAmount } }, { session });
    }

    await session.commitTransaction();
    return invoice;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// ─── Payments ─────────────────────────────────────────────────────────────────

const createPayment = async (body) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const invoice = await INVOICE_MODEL.findOne({ _id: body.invoiceId, isDeleted: false }).session(session);
    if (!invoice) throw { statusCode: 404, message: "Invoice not found", isOperational: true };
    if (invoice.paymentStatus === "paid") {
      throw { statusCode: 400, message: "Invoice is already fully paid", isOperational: true };
    }
    if (body.amount > invoice.remainingAmount) {
      throw { statusCode: 400, message: "Payment amount exceeds remaining balance", isOperational: true };
    }

    const [payment] = await PAYMENT_MODEL.create(
      [{ ...body, invoiceNumber: invoice.invoiceNumber, customerId: invoice.customerId }],
      { session }
    );

    const newPaid = invoice.paidAmount + body.amount;
    const newRemaining = invoice.grandTotal - newPaid;
    let newStatus = "partialPaid";
    if (newRemaining <= 0) newStatus = "paid";

    await INVOICE_MODEL.findByIdAndUpdate(
      body.invoiceId,
      { paidAmount: newPaid, remainingAmount: Math.max(0, newRemaining), paymentStatus: newStatus },
      { session }
    );

    if (invoice.customerId && body.amount > 0) {
      await CUSTOMER_MODEL.findByIdAndUpdate(invoice.customerId, { $inc: { remainingPayment: -body.amount } }, { session });
    }

    await session.commitTransaction();
    return payment;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

const getAllPayments = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.customerId) filter.customerId = query.customerId;
  if (query.invoiceId) filter.invoiceId = query.invoiceId;

  const [data, total] = await Promise.all([
    PAYMENT_MODEL.find(filter)
      .populate("customerId", "name mobile")
      .populate("invoiceId", "invoiceNumber grandTotal")
      .sort({ paymentDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PAYMENT_MODEL.countDocuments(filter),
  ]);
  return { data, meta: getPaginationMeta(total, page, limit) };
};

module.exports = { getAllInvoices, getInvoiceById, createInvoice, createPayment, getAllPayments };
