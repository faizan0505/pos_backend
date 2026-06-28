/**
 * Sales Report Pipeline
 * Groups invoice data by date range for reporting
 */
const salesReportPipeline = (fromDate, toDate) => [
  {
    $match: {
      invoiceDate: { $gte: fromDate, $lte: toDate },
      isDeleted: false,
    },
  },
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m-%d", date: "$invoiceDate" } },
      totalSales: { $sum: "$grandTotal" },
      totalDiscount: { $sum: "$discountAmount" },
      totalTax: { $sum: "$taxAmount" },
      invoiceCount: { $sum: 1 },
      paidAmount: { $sum: "$paidAmount" },
      remainingAmount: { $sum: "$remainingAmount" },
    },
  },
  { $sort: { _id: 1 } },
];

/**
 * Category-wise Sales Pipeline
 */
const categoryWiseSalesPipeline = (fromDate, toDate) => [
  {
    $match: {
      invoiceDate: { $gte: fromDate, $lte: toDate },
      isDeleted: false,
    },
  },
  { $unwind: "$items" },
  {
    $lookup: {
      from: "products",
      localField: "items.productId",
      foreignField: "_id",
      as: "product",
    },
  },
  { $unwind: "$product" },
  {
    $lookup: {
      from: "categories",
      localField: "product.categoryId",
      foreignField: "_id",
      as: "category",
    },
  },
  { $unwind: "$category" },
  {
    $group: {
      _id: "$category._id",
      categoryName: { $first: "$category.name" },
      totalRevenue: { $sum: "$items.total" },
      totalQuantity: { $sum: "$items.quantity" },
    },
  },
  { $sort: { totalRevenue: -1 } },
];

/**
 * Customer Balance Pipeline - outstanding balance per customer
 */
const customerBalancePipeline = () => [
  {
    $match: { isDeleted: false, remainingPayment: { $gt: 0 } },
  },
  {
    $lookup: {
      from: "invoices",
      let: { customerId: "$_id" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$customerId", "$$customerId"] },
            paymentStatus: { $in: ["pending", "partialPaid"] },
            isDeleted: false,
          },
        },
        { $project: { invoiceNumber: 1, grandTotal: 1, paidAmount: 1, remainingAmount: 1, invoiceDate: 1 } },
      ],
      as: "pendingInvoices",
    },
  },
  {
    $project: {
      name: 1,
      mobile: 1,
      email: 1,
      remainingPayment: 1,
      extraAmount: 1,
      pendingInvoices: 1,
    },
  },
  { $sort: { remainingPayment: -1 } },
];

/**
 * Inventory Distribution Pipeline
 * Stock value per category
 */
const inventoryDistributionPipeline = () => [
  { $match: { isDeleted: false } },
  {
    $lookup: {
      from: "variants",
      localField: "_id",
      foreignField: "productId",
      as: "variants",
    },
  },
  {
    $lookup: {
      from: "categories",
      localField: "categoryId",
      foreignField: "_id",
      as: "category",
    },
  },
  { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
  { $unwind: "$variants" },
  {
    $group: {
      _id: "$category._id",
      categoryName: { $first: "$category.name" },
      totalStockValue: { $sum: { $multiply: ["$variants.currentStock", "$variants.purchasePrice"] } },
      totalItems: { $sum: "$variants.currentStock" },
      variantCount: { $sum: 1 },
    },
  },
  { $sort: { totalStockValue: -1 } },
];

/**
 * Vendor Purchase Summary Pipeline
 */
const vendorPurchaseSummaryPipeline = (vendorId) => [
  {
    $match: {
      vendorId: vendorId,
      isDeleted: false,
    },
  },
  {
    $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalAmount: { $sum: "$grandTotal" },
      totalPaid: { $sum: "$paidAmount" },
      totalRemaining: { $sum: "$remainingAmount" },
    },
  },
];

/**
 * Monthly Revenue Pipeline (last 12 months)
 */
const monthlyRevenuePipeline = () => {
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  return [
    {
      $match: {
        invoiceDate: { $gte: twelveMonthsAgo },
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$invoiceDate" },
          month: { $month: "$invoiceDate" },
        },
        totalRevenue: { $sum: "$grandTotal" },
        totalPaid: { $sum: "$paidAmount" },
        invoiceCount: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ];
};

module.exports = {
  salesReportPipeline,
  categoryWiseSalesPipeline,
  customerBalancePipeline,
  inventoryDistributionPipeline,
  vendorPurchaseSummaryPipeline,
  monthlyRevenuePipeline,
};
