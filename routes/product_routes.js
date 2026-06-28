const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/product_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createProductSchema, updateProductSchema, createVariantSchema, updateVariantSchema } = require("../validators/product.validator");

router.use(authenticate);

// Barcode search (before :id routes)
router.get("/barcode/search", ctrl.searchByBarcode);

// Stats (before :id routes)
router.get("/stats", ctrl.getStats);

// Products
router.get("/", ctrl.getAll);
router.get("/:id", ctrl.getById);
router.post("/", validate(createProductSchema), ctrl.create);
router.put("/:id", validate(updateProductSchema), ctrl.update);
router.delete("/:id", authorize("super_admin"), ctrl.remove);

// Variants (nested under product)
router.get("/:productId/variants", ctrl.getAllVariants);

module.exports = router;
