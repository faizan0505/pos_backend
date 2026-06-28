const userService = require("../services/user.service");
const { successResponse } = require("../utils/response");

const getAll = async (req, res, next) => {
  try {
    const result = await userService.getAllUsers(req.query);
    return successResponse(res, 200, "Users fetched", result.data, result.meta);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);
    return successResponse(res, 200, "User fetched", user);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const user = await userService.createUser({ ...req.body, created_by: req.user._id, last_updated_by: req.user._id });
    return successResponse(res, 201, "User created successfully", user);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const user = await userService.updateUser(req.params.id, { ...req.body, last_updated_by: req.user._id });
    return successResponse(res, 200, "User updated successfully", user);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await userService.deleteUser(req.params.id);
    return successResponse(res, 200, "User deleted successfully");
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };