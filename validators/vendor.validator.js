const Joi = require("joi");

const createVendorSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  contactPerson: Joi.string().optional().allow(""),
  mobile: Joi.string().pattern(/^[0-9]{10}$/).required().messages({
    "string.pattern.base": "Mobile must be 10 digits",
  }),
  alternateNumber: Joi.string().pattern(/^[0-9]{10}$/).optional().allow("").messages({
    "string.pattern.base": "Alternate number must be 10 digits",
  }),
  email: Joi.string().email().optional().allow(""),
  gstNumber: Joi.string().uppercase().optional().allow(""),
  address: Joi.string().optional().allow(""),
  status: Joi.string().valid("active", "inactive").default("active"),
});

const updateVendorSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  contactPerson: Joi.string().allow(""),
  mobile: Joi.string().pattern(/^[0-9]{10}$/).messages({
    "string.pattern.base": "Mobile must be 10 digits",
  }),
  alternateNumber: Joi.string().pattern(/^[0-9]{10}$/).allow("").messages({
    "string.pattern.base": "Alternate number must be 10 digits",
  }),
  email: Joi.string().email().allow(""),
  gstNumber: Joi.string().uppercase().allow(""),
  address: Joi.string().allow(""),
  status: Joi.string().valid("active", "inactive"),
});

module.exports = { createVendorSchema, updateVendorSchema };
