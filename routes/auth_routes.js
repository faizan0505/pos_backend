const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth_controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { loginSchema, registerSchema, changePasswordSchema, refreshTokenSchema } = require("../validators/auth.validator");

router.post("/login", validate(loginSchema), authController.login);
router.post("/refresh-token", validate(refreshTokenSchema), authController.refreshToken);
router.post("/logout", authenticate, authController.logout);
router.post("/change-password", authenticate, validate(changePasswordSchema), authController.changePassword);
router.get("/profile", authenticate, authController.getProfile);

module.exports = router;
