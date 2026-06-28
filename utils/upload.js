/**
 * upload.js — Image upload utility
 *
 * Currently returns a hardcoded placeholder URL.
 * Later: replace the body of uploadImageToStorage() with S3/GCP SDK calls.
 *
 * Usage:
 *   const { url } = await uploadImageToStorage(buffer, originalname, mimetype);
 */

const GALLERY_MODEL = require("../models/gallery_model");

/**
 * Upload binary image data to storage.
 * @param {Buffer}  buffer       - Raw file buffer from multer
 * @param {string}  originalname - Original filename from client
 * @param {string}  mimetype     - MIME type (e.g. "image/jpeg")
 * @param {number}  size         - File size in bytes
 * @param {object}  dimensions   - { width, height } in pixels
 * @param {string}  folder       - Gallery folder name (default: "products")
 * @param {string}  uploadedBy   - User ID
 * @returns {{ url: string, galleryId: string }}
 */
const uploadImageToStorage = async (buffer, originalname, mimetype, size, dimensions = {}, folder = "products", uploadedBy = null) => {
  // ─── TODO: Replace this with actual S3 / GCP upload logic ────────────────
  // Example S3:
  //   const s3 = new AWS.S3();
  //   const result = await s3.upload({ Bucket, Key, Body: buffer, ContentType: mimetype }).promise();
  //   const url = result.Location;
  //
  // Example GCP:
  //   const file = bucket.file(`${folder}/${Date.now()}_${originalname}`);
  //   await file.save(buffer, { contentType: mimetype });
  //   const url = `https://storage.googleapis.com/${BUCKET_NAME}/${file.name}`;
  // ─────────────────────────────────────────────────────────────────────────

  // Hardcoded placeholder URL (replace when storage is configured)
  const url = `https://placehold.co/400x400/6366f1/ffffff?text=${encodeURIComponent(originalname)}`;

  // Save media record to Gallery
  const gallery = await GALLERY_MODEL.create({
    name: originalname,
    type: mimetype.startsWith("image/") ? "image" : "file",
    path: url,
    size: size || 0,
    mimeType: mimetype,
    originalName: originalname,
    width: dimensions.width || null,
    height: dimensions.height || null,
    thumbnail: url,
    folder: folder,
    isFolder: false,
    uploadedBy: uploadedBy || null,
  });

  return { url, galleryId: gallery._id.toString() };
};

module.exports = { uploadImageToStorage };
