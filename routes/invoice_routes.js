const express = require("express");
const ctrl = require("../controllers/invoice_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createInvoiceSchema, createPaymentSchema } = require("../validators/invoice.validator");

// Invoices
const invoiceRouter = express.Router();
invoiceRouter.use(authenticate);
invoiceRouter.get("/", ctrl.getAllInvoices);
invoiceRouter.get("/:id", ctrl.getInvoiceById);
invoiceRouter.post("/", validate(createInvoiceSchema), ctrl.createInvoice);

// Payments
const paymentRouter = express.Router();
paymentRouter.use(authenticate);
paymentRouter.get("/", ctrl.getAllPayments);
paymentRouter.post("/", validate(createPaymentSchema), ctrl.createPayment);

module.exports = { invoiceRouter, paymentRouter };
