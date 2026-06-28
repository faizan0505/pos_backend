const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/user_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { registerSchema } = require("../validators/auth.validator");

router.use(authenticate);

router.get("/", authorize("super_admin", "admin"), ctrl.getAll);
router.get("/:id", authorize("super_admin", "admin"), ctrl.getById);
router.post("/", authorize("super_admin"), validate(registerSchema), ctrl.create);
router.put("/:id", authorize("super_admin", "admin"), ctrl.update);
router.delete("/:id", authorize("super_admin"), ctrl.remove);

module.exports = router;
