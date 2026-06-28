const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/customer_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createCustomerSchema, updateCustomerSchema } = require("../validators/customer.validator");

router.use(authenticate);

router.get("/", ctrl.getAll);
router.get("/:id", ctrl.getById);
router.post("/", validate(createCustomerSchema), ctrl.create);
router.put("/:id", validate(updateCustomerSchema), ctrl.update);
router.delete("/:id", authorize("super_admin"), ctrl.remove);

module.exports = router;
