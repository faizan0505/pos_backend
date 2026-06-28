const bcrypt = require("bcryptjs");
const USER_MODEL = require("../models/user_model");
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require("../utils/jwt");

const login = async ({ email, password }) => {
  const user = await USER_MODEL.findOne({ email, isDeleted: false }).select("+password +refreshToken");
  if (!user) throw { statusCode: 401, message: "Invalid email or password", isOperational: true };
  if (user.status === "inactive") throw { statusCode: 403, message: "Account is inactive", isOperational: true };

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw { statusCode: 401, message: "Invalid email or password", isOperational: true };

  const payload = { id: user._id, role: user.role, email: user.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  user.refreshToken = refreshToken;
  await user.save();

  return {
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    accessToken,
    refreshToken,
  };
};

const refreshToken = async ({ refreshToken: token }) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw { statusCode: 401, message: "Invalid or expired refresh token", isOperational: true };
  }

  const user = await USER_MODEL.findOne({ _id: decoded.id, isDeleted: false }).select("+refreshToken");
  if (!user || user.refreshToken !== token) {
    throw { statusCode: 401, message: "Refresh token mismatch", isOperational: true };
  }

  const payload = { id: user._id, role: user.role, email: user.email };
  const newAccessToken = generateAccessToken(payload);
  const newRefreshToken = generateRefreshToken(payload);

  user.refreshToken = newRefreshToken;
  await user.save();

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

const logout = async (userId) => {
  await USER_MODEL.findByIdAndUpdate(userId, { refreshToken: null });
};

const changePassword = async (userId, { oldPassword, newPassword }) => {
  const user = await USER_MODEL.findById(userId).select("+password");
  if (!user) throw { statusCode: 404, message: "User not found", isOperational: true };

  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) throw { statusCode: 400, message: "Old password is incorrect", isOperational: true };

  user.password = await bcrypt.hash(newPassword, Number(process.env.BCRYPT_ROUNDS) || 12);
  await user.save();
};

module.exports = { login, refreshToken, logout, changePassword };
