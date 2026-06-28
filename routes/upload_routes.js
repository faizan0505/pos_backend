const express = require("express");
const multer = require("multer");
const { authenticate } = require("../middlewares/auth.middleware");
const { uploadImageToStorage } = require("../utils/upload");
const { successResponse } = require("../utils/response");

const router = express.Router();

// ─── Multer: memory storage (buffer sent to uploadImageToStorage) ─────────────
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/svg+xml"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed (jpeg, png, webp, gif, svg)"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

router.use(authenticate);

/**
 * POST /api/v1/upload/single
 * Upload a single image file.
 * Body: multipart/form-data  { file: <image>, folder?: string }
 * Returns: { url, galleryId }
 */
router.post("/single", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const folder = req.body.folder || "products";
    const { url, galleryId } = await uploadImageToStorage(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      req.file.size,
      {}, // dimensions — can integrate sharp here later
      folder,
      req.user?.id
    );

    return successResponse(res, 200, "Image uploaded successfully", { url, galleryId });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/v1/upload/multiple
 * Upload multiple images (up to 10).
 * Body: multipart/form-data  { files: [<image>, ...], folder?: string }
 * Returns: [{ url, galleryId }, ...]
 */
router.post("/multiple", upload.array("files", 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "No files uploaded" });
    }

    const folder = req.body.folder || "products";
    const results = await Promise.all(
      req.files.map((file) =>
        uploadImageToStorage(
          file.buffer,
          file.originalname,
          file.mimetype,
          file.size,
          {},
          folder,
          req.user?.id
        )
      )
    );

    return successResponse(res, 200, "Images uploaded successfully", results);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
