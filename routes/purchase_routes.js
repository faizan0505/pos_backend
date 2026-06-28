const express = require("express");
const ctrl = require("../controllers/purchase_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createPurchaseOrderSchema, updatePurchaseOrderSchema, createPurchaseReceiptSchema } = require("../validators/purchase.validator");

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

module.exports = { poRouter, prRouter, disbursementRouter };
