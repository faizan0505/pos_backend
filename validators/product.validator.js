const Joi = require("joi");

const variantInlineSchema = Joi.object({
  _id: Joi.string().optional(), // for updates
  name: Joi.string().optional().allow("", null),
  sku: Joi.string().uppercase().required(),
  barcode: Joi.string().optional().allow("", null),
  purchasePrice: Joi.number().min(0).required(),
  sellingPrice: Joi.number().min(0).required(),
  taxPercent: Joi.number().min(0).max(100).default(0),
  unit: Joi.string().default("pcs"),
  currentStock: Joi.number().default(0),
  minimumStock: Joi.number().default(5),
  status: Joi.string().valid("active", "inactive").default("active"),
  image: Joi.string().optional().allow("", null),
  galleryImages: Joi.array().items(Joi.string()).optional(),
});

const createProductSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  categoryIds: Joi.array().items(Joi.string().hex().length(24)).min(1).required().messages({
    "array.min": "At least one category is required",
  }),
  brandId: Joi.string().hex().length(24).optional().allow("", null),
  aisleId: Joi.string().hex().length(24).optional().allow("", null),
  description: Joi.string().optional().allow(""),
  status: Joi.string().valid("active", "inactive").default("active"),
  image: Joi.string().optional().allow(""),
  galleryImages: Joi.array().items(Joi.string()).optional(),
  variants: Joi.array().items(variantInlineSchema).optional(),
});

const updateProductSchema = Joi.object({
  name: Joi.string().min(2).max(200),
  categoryIds: Joi.array().items(Joi.string().hex().length(24)).min(1),
  brandId: Joi.string().hex().length(24).allow("", null),
  aisleId: Joi.string().hex().length(24).allow("", null),
  description: Joi.string().allow(""),
  status: Joi.string().valid("active", "inactive"),
  image: Joi.string().allow(""),
  galleryImages: Joi.array().items(Joi.string()),
  variants: Joi.array().items(variantInlineSchema).optional(),
});

const createVariantSchema = Joi.object({
  productId: Joi.string().hex().length(24).required(),
  name: Joi.string().optional().allow("", null),
  sku: Joi.string().uppercase().required(),
  barcode: Joi.string().optional().allow(""),
  purchasePrice: Joi.number().min(0).required(),
  sellingPrice: Joi.number().min(0).required(),
  taxPercent: Joi.number().min(0).max(100).default(0),
  unit: Joi.string().default("pcs"),
  currentStock: Joi.number().default(0),
  minimumStock: Joi.number().default(5),
  status: Joi.string().valid("active", "inactive").default("active"),
  image: Joi.string().optional().allow(""),
  galleryImages: Joi.array().items(Joi.string()).optional(),
});

const updateVariantSchema = Joi.object({
  name: Joi.string().optional().allow("", null),
  sku: Joi.string().uppercase(),
  barcode: Joi.string().allow(""),
  purchasePrice: Joi.number().min(0),
  sellingPrice: Joi.number().min(0),
  taxPercent: Joi.number().min(0).max(100),
  unit: Joi.string(),
  minimumStock: Joi.number().min(0),
  status: Joi.string().valid("active", "inactive"),
  image: Joi.string().allow(""),
  galleryImages: Joi.array().items(Joi.string()),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  createVariantSchema,
  updateVariantSchema,
};
