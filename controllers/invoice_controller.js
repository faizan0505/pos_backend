const invoiceService = require("../services/invoice.service");
const { successResponse } = require("../utils/response");

const getAllInvoices = async (req, res, next) => {
  try {
    const result = await invoiceService.getAllInvoices(req.query);
    return successResponse(res, 200, "Invoices fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await invoiceService.getInvoiceById(req.params.id);
    return successResponse(res, 200, "Invoice fetched", invoice);
  } catch (err) { next(err); }
};

const createInvoice = async (req, res, next) => {
  try {
    const invoice = await invoiceService.createInvoice(req.body);
    return successResponse(res, 201, "Invoice created successfully", invoice);
  } catch (err) { next(err); }
};

const createPayment = async (req, res, next) => {
  try {
    const payment = await invoiceService.createPayment(req.body);
    return successResponse(res, 201, "Payment recorded successfully", payment);
  } catch (err) { next(err); }
};

const getAllPayments = async (req, res, next) => {
  try {
    const result = await invoiceService.getAllPayments(req.query);
    return successResponse(res, 200, "Payments fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

module.exports = { getAllInvoices, getInvoiceById, createInvoice, createPayment, getAllPayments };
