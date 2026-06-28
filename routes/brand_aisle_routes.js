const express = require("express");
const router = express.Router();
const brandCtrl = require("../controllers/brand_controller");
const aisleCtrl = require("../controllers/aisle_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");

// Brands
const brandRouter = express.Router();
brandRouter.use(authenticate);
brandRouter.get("/", brandCtrl.getAll);
brandRouter.get("/:id", brandCtrl.getById);
brandRouter.post("/", brandCtrl.create);
brandRouter.put("/:id", brandCtrl.update);
brandRouter.delete("/:id", authorize("super_admin"), brandCtrl.remove);

// Aisles
const aisleRouter = express.Router();
aisleRouter.use(authenticate);
aisleRouter.get("/", aisleCtrl.getAll);
aisleRouter.get("/:id", aisleCtrl.getById);
aisleRouter.post("/", aisleCtrl.create);
aisleRouter.put("/:id", aisleCtrl.update);
aisleRouter.delete("/:id", authorize("super_admin"), aisleCtrl.remove);

module.exports = { brandRouter, aisleRouter };
