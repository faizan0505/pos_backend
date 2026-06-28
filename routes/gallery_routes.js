const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/gallery_controller");
const { authenticate } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/stats", ctrl.getStats);
router.get("/folders", ctrl.getFolders);
router.get("/", ctrl.getAll);
router.get("/:id", ctrl.getById);
router.delete("/:id", ctrl.remove);

module.exports = router;
