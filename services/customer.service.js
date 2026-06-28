const CUSTOMER_MODEL = require("../models/customer_model");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");

const getAllCustomers = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };

  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: "i" } },
      { mobile: { $regex: query.search, $options: "i" } },
      { email: { $regex: query.search, $options: "i" } },
    ];
  }
  if (query.status) filter.status = query.status;

  const [data, total] = await Promise.all([
    CUSTOMER_MODEL.find(filter)
      .populate("created_by", "name")
      .populate("last_updated_by", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CUSTOMER_MODEL.countDocuments(filter),
  ]);

  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getCustomerById = async (id) => {
  const customer = await CUSTOMER_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("created_by", "name")
    .populate("last_updated_by", "name")
    .lean();
  if (!customer) throw { statusCode: 404, message: "Customer not found", isOperational: true };
  return customer;
};

const createCustomer = async (body) => {
  const customer = await CUSTOMER_MODEL.create(body);
  return customer;
};

const updateCustomer = async (id, body) => {
  const customer = await CUSTOMER_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: body },
    { new: true, runValidators: true }
  );
  if (!customer) throw { statusCode: 404, message: "Customer not found", isOperational: true };
  return customer;
};

const deleteCustomer = async (id) => {
  const customer = await CUSTOMER_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!customer) throw { statusCode: 404, message: "Customer not found", isOperational: true };
};

module.exports = { getAllCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer };
