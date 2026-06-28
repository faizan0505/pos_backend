const Joi = require("joi");

const createCustomerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  mobile: Joi.string().pattern(/^[0-9]{10}$/).required().messages({
    "string.pattern.base": "Mobile must be 10 digits",
  }),
  email: Joi.string().email().optional().allow(""),
  address: Joi.string().optional().allow(""),
  gstNumber: Joi.string().uppercase().optional().allow(""),
  status: Joi.string().valid("active", "inactive").default("active"),
});

const updateCustomerSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  mobile: Joi.string().pattern(/^[0-9]{10}$/).messages({
    "string.pattern.base": "Mobile must be 10 digits",
  }),
  email: Joi.string().email().allow(""),
  address: Joi.string().allow(""),
  gstNumber: Joi.string().uppercase().allow(""),
  status: Joi.string().valid("active", "inactive"),
});

module.exports = { createCustomerSchema, updateCustomerSchema };
