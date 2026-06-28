const INVOICE_MODEL = require("../models/invoice_model");
const { PURCHASE_RECEIPT_MODEL } = require("../models/purchase_receipt_model");
const PAYMENT_MODEL = require("../models/payment_model");
const DISBURSEMENT_MODEL = require("../models/disbursement_model");
const PRODUCT_MODEL = require("../models/product_model");
const CUSTOMER_MODEL = require("../models/customer_model");
const VENDOR_MODEL = require("../models/vendor_model");
const VARIANT_MODEL = require("../models/variant_model");

const getDashboardStats = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    todaySales,
    monthlySales,
    totalRevenue,
    pendingPayments,
    totalProducts,
    totalCustomers,
    totalVendors,
    pendingVendorPayments,
  ] = await Promise.all([
    INVOICE_MODEL.aggregate([
      { $match: { invoiceDate: { $gte: today }, isDeleted: false } },
      { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
    ]),
    INVOICE_MODEL.aggregate([
      { $match: { invoiceDate: { $gte: monthStart }, isDeleted: false } },
      { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
    ]),
    INVOICE_MODEL.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: null, total: { $sum: "$grandTotal" } } },
    ]),
    INVOICE_MODEL.aggregate([
      { $match: { paymentStatus: { $in: ["pending", "partialPaid"] }, isDeleted: false } },
      { $group: { _id: null, total: { $sum: "$remainingAmount" } } },
    ]),
    PRODUCT_MODEL.countDocuments({ isDeleted: false }),
    CUSTOMER_MODEL.countDocuments({ isDeleted: false }),
    VENDOR_MODEL.countDocuments({ isDeleted: false }),
    PURCHASE_RECEIPT_MODEL.aggregate([
      { $match: { paymentStatus: { $in: ["pending", "partialPaid"] }, isDeleted: false } },
      { $group: { _id: null, total: { $sum: "$remainingAmount" } } },
    ]),
  ]);

  return {
    todaySales: { amount: todaySales[0]?.total || 0, count: todaySales[0]?.count || 0 },
    monthlySales: { amount: monthlySales[0]?.total || 0, count: monthlySales[0]?.count || 0 },
    totalRevenue: totalRevenue[0]?.total || 0,
    pendingPayments: pendingPayments[0]?.total || 0,
    pendingVendorPayments: pendingVendorPayments[0]?.total || 0,
    totalProducts,
    totalCustomers,
    totalVendors,
  };
};

const getSalesTrend = async (days = 30) => {
  const from = new Date();
  from.setDate(from.getDate() - Number(days));

  return INVOICE_MODEL.aggregate([
    { $match: { invoiceDate: { $gte: from }, isDeleted: false } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$invoiceDate" } },
        total: { $sum: "$grandTotal" },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

const getTopSellingProducts = async (limit = 10) => {
  return INVOICE_MODEL.aggregate([
    { $match: { isDeleted: false } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.productId",
        totalQuantity: { $sum: "$items.quantity" },
        totalRevenue: { $sum: "$items.total" },
      },
    },
    { $sort: { totalQuantity: -1 } },
    { $limit: Number(limit) },
    {
      $lookup: {
        from: "products",
        localField: "_id",
        foreignField: "_id",
        as: "product",
      },
    },
    { $unwind: "$product" },
    { $project: { "product.name": 1, totalQuantity: 1, totalRevenue: 1 } },
  ]);
};

const getLowStockProducts = async (limit = 20) => {
  return VARIANT_MODEL.aggregate([
    { $match: { isDeleted: false, $expr: { $lt: ["$currentStock", "$minimumStock"] } } },
    {
      $lookup: {
        from: "products",
        localField: "productId",
        foreignField: "_id",
        as: "product",
      },
    },
    { $unwind: "$product" },
    { $project: { sku: 1, currentStock: 1, minimumStock: 1, "product.name": 1, "product._id": 1 } },
    { $limit: Number(limit) },
  ]);
};

module.exports = { getDashboardStats, getSalesTrend, getTopSellingProducts, getLowStockProducts };
