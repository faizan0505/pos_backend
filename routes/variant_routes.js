const express = require("express");
const ctrl = require("../controllers/product_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createVariantSchema, updateVariantSchema } = require("../validators/product.validator");

const router = express.Router();
router.use(authenticate);

router.get("/", ctrl.getAllVariants.bind(null));
router.get("/:id", ctrl.getVariantById);
router.post("/", validate(createVariantSchema), ctrl.createVariant);
router.put("/:id", validate(updateVariantSchema), ctrl.updateVariant);
router.delete("/:id", authorize("super_admin"), ctrl.removeVariant);

module.exports = router;
