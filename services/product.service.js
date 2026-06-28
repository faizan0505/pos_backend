const mongoose = require("mongoose");
const PRODUCT_MODEL = require("../models/product_model");
const VARIANT_MODEL = require("../models/variant_model");
const { parsePagination, getPaginationMeta } = require("../utils/helpers");

// ─── Products ────────────────────────────────────────────────────────────────

const buildProductLookupPipeline = () => {
  return [
    {
      $lookup: {
        from: "variants",
        localField: "_id",
        foreignField: "productId",
        as: "variants"
      }
    },
    {
      $addFields: {
        variants: {
          $filter: {
            input: "$variants",
            as: "v",
            cond: {
              $and: [
                { $ne: ["$$v.isDeleted", true] },
                { $ne: ["$$v.status", "inactive"] }
              ]
            }
          }
        }
      }
    },

    {
      $lookup: {
        from: "categories",
        localField: "categoryIds",
        foreignField: "_id",
        as: "categoryIds"
      }
    },
    {
      $lookup: {
        from: "brands",
        localField: "brandId",
        foreignField: "_id",
        as: "brandId"
      }
    },
    { $unwind: { path: "$brandId", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "aisles",
        localField: "aisleId",
        foreignField: "_id",
        as: "aisleId"
      }
    },
    { $unwind: { path: "$aisleId", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "users",
        localField: "created_by",
        foreignField: "_id",
        as: "created_by"
      }
    },
    { $unwind: { path: "$created_by", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "users",
        localField: "last_updated_by",
        foreignField: "_id",
        as: "last_updated_by"
      }
    },
    { $unwind: { path: "$last_updated_by", preserveNullAndEmptyArrays: true } }
  ];
};

const getAllProducts = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const matchStage = { isDeleted: false };
  if (query.status) {
    matchStage.status = query.status;
  } else {
    matchStage.status = "active";
  }

  if (query.search) matchStage.name = { $regex: query.search, $options: "i" };

  if (query.categoryId) {
    let rawCatIds = Array.isArray(query.categoryId) ? query.categoryId : [query.categoryId];
    let catIds = rawCatIds.flatMap(id => id.split(',')).map(id => id.trim()).filter(Boolean);
    matchStage.categoryIds = { $in: catIds.map(id => new mongoose.Types.ObjectId(id)) };
  }

  if (query.brandId) matchStage.brandId = new mongoose.Types.ObjectId(query.brandId);
  if (query.aisleId) matchStage.aisleId = new mongoose.Types.ObjectId(query.aisleId);

  const pipeline = [{ $match: matchStage }, ...buildProductLookupPipeline()];

  // Low stock filter based on the populated variants
  if (query.lowStock === "true") {
    pipeline.push({
      $match: {
        variants: {
          $elemMatch: {
            $expr: { $lt: ["$currentStock", "$minimumStock"] }
          }
        }
      }
    });
  }

  // Sorting
  let sortObj = { createdAt: -1 };
  if (query.sort === "alpha") sortObj = { name: 1 };
  pipeline.push({ $sort: sortObj });

  pipeline.push({
    $facet: {
      data: [{ $skip: skip }, { $limit: limit }],
      totalCount: [{ $count: "count" }]
    }
  });

  const result = await PRODUCT_MODEL.aggregate(pipeline);
  const data = result[0].data;
  const total = result[0].totalCount[0]?.count || 0;

  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getProductStats = async () => {
  const totalProducts = await PRODUCT_MODEL.countDocuments({ isDeleted: false });
  const lowStockProductIds = await VARIANT_MODEL.distinct("productId", {
    isDeleted: false,
    $expr: { $lt: ["$currentStock", "$minimumStock"] },
  });
  const lowStockCount = await PRODUCT_MODEL.countDocuments({
    isDeleted: false,
    _id: { $in: lowStockProductIds },
  });
  return { total: totalProducts, lowStock: lowStockCount };
};

const getProductById = async (id) => {
  const pipeline = [
    { $match: { _id: new mongoose.Types.ObjectId(id), isDeleted: false } },
    ...buildProductLookupPipeline()
  ];

  const [product] = await PRODUCT_MODEL.aggregate(pipeline);
  if (!product) throw { statusCode: 404, message: "Product not found", isOperational: true };

  return product;
};

const createProduct = async (body) => {
  const { variants = [], ...productData } = body;
  const product = await PRODUCT_MODEL.create(productData);

  if (variants.length > 0) {
    const variantDocs = variants.map((v) => ({
      ...v,
      productId: product._id,
    }));
    await VARIANT_MODEL.insertMany(variantDocs, { ordered: false });
  }

  return product;
};

const updateProduct = async (id, body) => {
  const { variants, ...productData } = body;

  const product = await PRODUCT_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: productData },
    { new: true }
  );
  if (!product) throw { statusCode: 404, message: "Product not found", isOperational: true };

  if (variants) {
    const variantIds = variants.filter((v) => v._id).map((v) => v._id);
    await VARIANT_MODEL.updateMany(
      { productId: id, _id: { $nin: variantIds } },
      { $set: { isDeleted: true } }
    );

    if (variants.length > 0) {
      for (const v of variants) {
        if (v._id) {
          await VARIANT_MODEL.findOneAndUpdate(
            { _id: v._id, isDeleted: false },
            { $set: { ...v, productId: id } },
            { upsert: true, new: true }
          );
        } else {
          await VARIANT_MODEL.create({ ...v, productId: id });
        }
      }
    }
  }

  return product;
};

const deleteProduct = async (id) => {
  const product = await PRODUCT_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!product) throw { statusCode: 404, message: "Product not found", isOperational: true };
  await VARIANT_MODEL.updateMany({ productId: id }, { isDeleted: true });
};

// ─── Variants ────────────────────────────────────────────────────────────────

const getAllVariants = async (productId, query) => {
  const { page, limit, skip } = parsePagination(query);

  const matchStage = { isDeleted: false };
  if (query.status) {
    matchStage.status = query.status;
  } else {
    matchStage.status = "active";
  }
  if (productId) matchStage.productId = new mongoose.Types.ObjectId(productId);

  if (query.lowStock === "true") {
    matchStage.$expr = { $lt: ["$currentStock", "$minimumStock"] };
  }

  const pipeline = [
    { $match: matchStage },
    {
      $lookup: {
        from: "products",
        localField: "productId",
        foreignField: "_id",
        as: "productId"
      }
    },
    { $unwind: { path: "$productId", preserveNullAndEmptyArrays: true } },
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        data: [{ $skip: skip }, { $limit: limit }],
        totalCount: [{ $count: "count" }]
      }
    }
  ];

  const result = await VARIANT_MODEL.aggregate(pipeline);
  const data = result[0].data;
  const total = result[0].totalCount[0]?.count || 0;

  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getVariantById = async (id) => {
  const pipeline = [
    { $match: { _id: new mongoose.Types.ObjectId(id), isDeleted: false } },
    {
      $lookup: {
        from: "products",
        localField: "productId",
        foreignField: "_id",
        as: "productId"
      }
    },
    { $unwind: { path: "$productId", preserveNullAndEmptyArrays: true } }
  ];
  const [variant] = await VARIANT_MODEL.aggregate(pipeline);
  if (!variant) throw { statusCode: 404, message: "Variant not found", isOperational: true };
  return variant;
};

const createVariant = async (body) => {
  return await VARIANT_MODEL.create(body);
};

const updateVariant = async (id, body) => {
  const variant = await VARIANT_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: body },
    { new: true }
  );
  if (!variant) throw { statusCode: 404, message: "Variant not found", isOperational: true };
  return variant;
};

const deleteVariant = async (id) => {
  const variant = await VARIANT_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!variant) throw { statusCode: 404, message: "Variant not found", isOperational: true };
};

const searchByBarcode = async (barcode) => {
  const pipeline = [
    { $match: { barcode, isDeleted: false } },
    {
      $lookup: {
        from: "products",
        localField: "productId",
        foreignField: "_id",
        as: "productId"
      }
    },
    { $unwind: { path: "$productId", preserveNullAndEmptyArrays: true } }
  ];
  const [variant] = await VARIANT_MODEL.aggregate(pipeline);
  if (!variant) throw { statusCode: 404, message: "No product found with this barcode", isOperational: true };
  return variant;
};

module.exports = {
  getAllProducts,
  getProductStats,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getAllVariants,
  getVariantById,
  createVariant,
  updateVariant,
  deleteVariant,
  searchByBarcode,
};
