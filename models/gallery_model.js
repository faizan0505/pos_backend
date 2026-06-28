const mongoose = require("mongoose");

const gallerySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    originalName: {
      type: String,
      trim: true,
    },
    type: {
      type: String,
      trim: true, // "image" | "video" | "file" | "folder"
      default: "image",
    },
    mimeType: {
      type: String,
      trim: true, // e.g. "image/jpeg"
    },
    path: {
      type: String,
      trim: true, // Final storage URL
    },
    size: {
      type: Number, // bytes
      default: 0,
    },
    width: {
      type: Number, // pixels
      default: null,
    },
    height: {
      type: Number, // pixels
      default: null,
    },
    thumbnail: {
      type: String, // thumbnail URL (same as path for images)
    },
    folder: {
      type: String,
      trim: true,
      default: "products", // logical folder name
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    isFolder: {
      type: Boolean,
      default: false,
    },
    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "galleries",
      default: null,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
    last_updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
  },
  { timestamps: true }
);

const GALLERY_MODEL = mongoose.model("galleries", gallerySchema);
module.exports = GALLERY_MODEL;
