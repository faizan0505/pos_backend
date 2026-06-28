const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/category_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");

router.use(authenticate);

router.get("/", ctrl.getAll);
router.get("/:id", ctrl.getById);
router.post("/", ctrl.create);
router.put("/:id", ctrl.update);
router.delete("/:id", authorize("super_admin"), ctrl.remove);

module.exports = router;
