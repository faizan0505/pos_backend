const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/vendor_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createVendorSchema, updateVendorSchema } = require("../validators/vendor.validator");

router.use(authenticate);

router.get("/", ctrl.getAll);
router.get("/:id", ctrl.getById);
router.post("/", validate(createVendorSchema), ctrl.create);
router.put("/:id", validate(updateVendorSchema), ctrl.update);
router.delete("/:id", authorize("super_admin"), ctrl.remove);

module.exports = router;
