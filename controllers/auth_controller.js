const authService = require("../services/auth.service");
const { successResponse } = require("../utils/response");

const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    return successResponse(res, 200, "Login successful", result);
  } catch (err) {
    next(err);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const result = await authService.refreshToken(req.body);
    return successResponse(res, 200, "Token refreshed", result);
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user.id);
    return successResponse(res, 200, "Logged out successfully");
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    await authService.changePassword(req.user.id, req.body);
    return successResponse(res, 200, "Password changed successfully");
  } catch (err) {
    next(err);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const USER_MODEL = require("../models/user_model");
    const user = await USER_MODEL.findById(req.user.id).lean();
    return successResponse(res, 200, "Profile fetched", user);
  } catch (err) {
    next(err);
  }
};

module.exports = { login, refreshToken, logout, changePassword, getProfile };
