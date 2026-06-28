const express = require("express");
const ctrl = require("../controllers/misc_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");

// Adjustments
const adjustmentRouter = express.Router();
adjustmentRouter.use(authenticate);
adjustmentRouter.get("/", ctrl.getAllAdjustments);
adjustmentRouter.post("/", ctrl.createAdjustment);

// RMS (Returns)
const rmsRouter = express.Router();
rmsRouter.use(authenticate);
rmsRouter.get("/", ctrl.getAllReturns);
rmsRouter.post("/", ctrl.createReturn);
rmsRouter.patch("/:id/refund", ctrl.processRefund);

// Dashboard
const dashboardRouter = express.Router();
dashboardRouter.use(authenticate);
dashboardRouter.get("/", ctrl.getDashboard);
dashboardRouter.get("/sales-trend", ctrl.getSalesTrend);
dashboardRouter.get("/top-products", ctrl.getTopProducts);
dashboardRouter.get("/low-stock", ctrl.getLowStock);

module.exports = { adjustmentRouter, rmsRouter, dashboardRouter };
