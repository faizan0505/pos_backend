const bcrypt = require("bcryptjs");
const USER_MODEL = require("../models/user_model");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");

const getAllUsers = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };

  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: "i" } },
      { email: { $regex: query.search, $options: "i" } },
      { mobile: { $regex: query.search, $options: "i" } },
    ];
  }
  if (query.role) filter.role = query.role;
  if (query.status) filter.status = query.status;

  const [data, total] = await Promise.all([
    USER_MODEL.find(filter)
      .populate("created_by", "name")
      .populate("last_updated_by", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    USER_MODEL.countDocuments(filter),
  ]);

  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getUserById = async (id) => {
  const user = await USER_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("created_by", "name")
    .populate("last_updated_by", "name")
    .lean();
  if (!user) throw { statusCode: 404, message: "User not found", isOperational: true };
  return user;
};

const createUser = async (body) => {
  const existing = await USER_MODEL.findOne({ email: body.email });
  if (existing) throw { statusCode: 409, message: "Email already exists", isOperational: true };

  const hashedPassword = await bcrypt.hash(body.password, Number(process.env.BCRYPT_ROUNDS) || 12);
  const user = await USER_MODEL.create({ ...body, password: hashedPassword });
  return user;
};

const updateUser = async (id, body) => {
  const updateData = { ...body };
  if (updateData.password && updateData.password.trim() !== "") {
    if (updateData.password.trim().length < 6) {
      throw { statusCode: 400, message: "Password must be at least 6 characters", isOperational: true };
    }
    updateData.password = await bcrypt.hash(updateData.password, Number(process.env.BCRYPT_ROUNDS) || 12);
  } else {
    delete updateData.password;
  }

  const user = await USER_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: updateData },
    { new: true, runValidators: true }
  );
  if (!user) throw { statusCode: 404, message: "User not found", isOperational: true };
  return user;
};

const deleteUser = async (id) => {
  const user = await USER_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!user) throw { statusCode: 404, message: "User not found", isOperational: true };
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, deleteUser };
