const customerService = require("../services/customer.service");
const { successResponse } = require("../utils/response");

const getAll = async (req, res, next) => {
  try {
    const result = await customerService.getAllCustomers(req.query);
    return successResponse(res, 200, "Customers fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const customer = await customerService.getCustomerById(req.params.id);
    return successResponse(res, 200, "Customer fetched", customer);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const customer = await customerService.createCustomer({ ...req.body, created_by: req.user._id, last_updated_by: req.user._id });
    return successResponse(res, 201, "Customer created successfully", customer);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const customer = await customerService.updateCustomer(req.params.id, { ...req.body, last_updated_by: req.user._id });
    return successResponse(res, 200, "Customer updated successfully", customer);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await customerService.deleteCustomer(req.params.id);
    return successResponse(res, 200, "Customer deleted successfully");
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
