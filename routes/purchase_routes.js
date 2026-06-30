const express = require("express");
const ctrl = require("../controllers/purchase_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const {
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  createPurchaseReceiptSchema,
  createDisbursementSchema,
} = require("../validators/purchase.validator");

// Purchase Orders
const poRouter = express.Router();
poRouter.use(authenticate);
poRouter.get("/", ctrl.getAllPOs);
poRouter.get("/:id", ctrl.getPOById);
poRouter.post("/", validate(createPurchaseOrderSchema), ctrl.createPO);
poRouter.put("/:id", validate(updatePurchaseOrderSchema), ctrl.updatePO);
poRouter.delete("/:id", authorize("super_admin"), ctrl.deletePO);

// Purchase Receipts
const prRouter = express.Router();
prRouter.use(authenticate);
prRouter.get("/", ctrl.getAllPRs);
prRouter.get("/:id", ctrl.getPRById);
prRouter.post("/", validate(createPurchaseReceiptSchema), ctrl.createPR);

// Disbursements
const disbursementRouter = express.Router();
disbursementRouter.use(authenticate);
disbursementRouter.get("/", ctrl.getAllDisbursements);
disbursementRouter.post("/", validate(createDisbursementSchema), ctrl.createDisbursement);

// Vendor Balance (used when opening PR create form to show vendor dues/advance)
const vendorBalanceRouter = express.Router();
vendorBalanceRouter.use(authenticate);
vendorBalanceRouter.get("/:vendorId", ctrl.getVendorBalance);

module.exports = { poRouter, prRouter, disbursementRouter, vendorBalanceRouter };
