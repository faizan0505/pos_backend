const mongoose = require("mongoose");
const { PURCHASE_ORDER_MODEL, PURCHASE_ORDER_ITEM_MODEL } = require("../models/purchase_order_model");
const { PURCHASE_RECEIPT_MODEL, PURCHASE_RECEIPT_ITEM_MODEL } = require("../models/purchase_receipt_model");
const DISBURSEMENT_MODEL = require("../models/disbursement_model");
const VARIANT_MODEL = require("../models/variant_model");
const VENDOR_MODEL = require("../models/vendor_model");
const { parsePagination, getPaginationMeta, generatePONumber, generatePRNumber } = require("../utils/helpers");

// ─── Purchase Orders ─────────────────────────────────────────────────────────

const getAllPOs = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.vendorId) filter.vendorId = query.vendorId;
  if (query.fulfillmentStatus) filter.fulfillmentStatus = query.fulfillmentStatus;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;

  if (query.search) {
    const vendors = await VENDOR_MODEL.find({
      $or: [
        { name: { $regex: query.search, $options: "i" } },
        { companyName: { $regex: query.search, $options: "i" } }
      ]
    }).select("_id").lean();
    const vendorIdsToMatch = vendors.map(v => v._id);
    filter.$or = [
      { poNumber: { $regex: query.search, $options: "i" } },
      { vendorId: { $in: vendorIdsToMatch } }
    ];
  }

  const [data, total] = await Promise.all([
    PURCHASE_ORDER_MODEL.find(filter)
      .populate("vendorId", "name companyName mobile")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PURCHASE_ORDER_MODEL.countDocuments(filter),
  ]);
  
  // Populate item counts
  for (let po of data) {
    po.itemCount = await PURCHASE_ORDER_ITEM_MODEL.countDocuments({ poId: po._id });
  }

  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getPOById = async (id) => {
  const po = await PURCHASE_ORDER_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("vendorId", "name companyName mobile email")
    .lean();
  if (!po) throw { statusCode: 404, message: "Purchase order not found", isOperational: true };

  const items = await PURCHASE_ORDER_ITEM_MODEL.find({ poId: id })
    .populate("productId", "name image")
    .populate("variantId", "sku barcode unit")
    .lean();
  
  // Fetch associated PRs
  const prs = await PURCHASE_RECEIPT_MODEL.find({ poId: id, isDeleted: false }).lean();
  return { ...po, items, prs };
};

const createPO = async (body) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const count = await PURCHASE_ORDER_MODEL.countDocuments();
    const poNumber = generatePONumber(count + 1);

    const totalAmount = body.items.reduce((sum, item) => sum + item.quantity * item.purchasePrice, 0);

    const [po] = await PURCHASE_ORDER_MODEL.create(
      [{ vendorId: body.vendorId, vendorPhone: body.vendorPhone, alternateNumber: body.alternateNumber,
         poNumber, orderDate: body.orderDate, note: body.note, totalAmount, remainingAmount: totalAmount,
         created_by: body.created_by, last_updated_by: body.last_updated_by }],
      { session }
    );

    const poItems = body.items.map((item) => ({ 
      ...item, poId: po._id, created_by: body.created_by, last_updated_by: body.last_updated_by 
    }));
    await PURCHASE_ORDER_ITEM_MODEL.insertMany(poItems, { session });

    await session.commitTransaction();
    return po;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

const updatePO = async (id, body) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const po = await PURCHASE_ORDER_MODEL.findOne({ _id: id, isDeleted: false }).session(session);
    if (!po) throw { statusCode: 404, message: "Purchase order not found", isOperational: true };

    const existingItems = await PURCHASE_ORDER_ITEM_MODEL.find({ poId: id }).session(session);
    const existingItemsMap = new Map(existingItems.map(i => [i._id.toString(), i]));

    let newTotalAmount = 0;
    const itemsToUpsert = [];

    for (const item of body.items) {
      if (item._id && existingItemsMap.has(item._id.toString())) {
        const ext = existingItemsMap.get(item._id.toString());
        if (item.quantity < ext.receivedQuantity) {
          throw { statusCode: 400, message: `Cannot reduce quantity of item ${ext.variantId} below received quantity (${ext.receivedQuantity})`, isOperational: true };
        }
        newTotalAmount += item.quantity * item.purchasePrice;
        itemsToUpsert.push({ ...item, last_updated_by: body.last_updated_by });
        existingItemsMap.delete(item._id.toString());
      } else {
        // new item
        newTotalAmount += item.quantity * item.purchasePrice;
        itemsToUpsert.push({ ...item, poId: id, created_by: body.created_by, last_updated_by: body.last_updated_by });
      }
    }

    // any item left in existingItemsMap is to be removed
    for (const [itemId, ext] of existingItemsMap.entries()) {
      if (ext.receivedQuantity > 0) {
        throw { statusCode: 400, message: "Cannot remove an item that has already been partially or fully received.", isOperational: true };
      }
      await PURCHASE_ORDER_ITEM_MODEL.deleteOne({ _id: itemId }, { session });
    }

    for (const item of itemsToUpsert) {
      if (item._id) {
        await PURCHASE_ORDER_ITEM_MODEL.updateOne({ _id: item._id }, { $set: { quantity: item.quantity, purchasePrice: item.purchasePrice, last_updated_by: item.last_updated_by } }, { session });
      } else {
        await PURCHASE_ORDER_ITEM_MODEL.create([item], { session });
      }
    }

    // Recalculate fulfillment status
    const allItems = await PURCHASE_ORDER_ITEM_MODEL.find({ poId: id }).session(session);
    let allReceived = true;
    let anyReceived = false;
    for (let i of allItems) {
      if (i.receivedQuantity > 0) anyReceived = true;
      if (i.receivedQuantity < i.quantity) allReceived = false;
    }
    let newFulfillmentStatus = "pending";
    if (allReceived) newFulfillmentStatus = "fulfilled";
    else if (anyReceived) newFulfillmentStatus = "partial";

    // Recalculate payment stuff
    po.totalAmount = newTotalAmount;
    po.remainingAmount = po.totalAmount - po.paidAmount;
    po.fulfillmentStatus = newFulfillmentStatus;
    po.note = body.note;
    po.last_updated_by = body.last_updated_by;
    po.vendorPhone = body.vendorPhone || po.vendorPhone;
    po.alternateNumber = body.alternateNumber || po.alternateNumber;
    await po.save({ session });

    await session.commitTransaction();
    return po;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

const deletePO = async (id) => {
  const hasPR = await PURCHASE_RECEIPT_MODEL.exists({ poId: id, isDeleted: false });
  if (hasPR) {
    throw { statusCode: 400, message: "Cannot delete PO: Purchase receipt exists for this order", isOperational: true };
  }
  const po = await PURCHASE_ORDER_MODEL.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!po) throw { statusCode: 404, message: "Purchase order not found", isOperational: true };
  await PURCHASE_ORDER_ITEM_MODEL.deleteMany({ poId: id });
};

// ─── Purchase Receipts ────────────────────────────────────────────────────────

const getAllPRs = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.vendorId) filter.vendorId = query.vendorId;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  
  if (query.search) {
    const vendors = await VENDOR_MODEL.find({
      $or: [
        { name: { $regex: query.search, $options: "i" } },
        { companyName: { $regex: query.search, $options: "i" } }
      ]
    }).select("_id").lean();
    const vendorIdsToMatch = vendors.map(v => v._id);
    
    // Also try to find by PO Number
    const pos = await PURCHASE_ORDER_MODEL.find({ poNumber: { $regex: query.search, $options: "i" } }).select("_id").lean();
    const poIdsToMatch = pos.map(p => p._id);

    filter.$or = [
      { prNumber: { $regex: query.search, $options: "i" } },
      { vendorId: { $in: vendorIdsToMatch } },
      { poId: { $in: poIdsToMatch } }
    ];
  }

  const [data, total] = await Promise.all([
    PURCHASE_RECEIPT_MODEL.find(filter)
      .populate("vendorId", "name companyName mobile")
      .populate("poId", "poNumber")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PURCHASE_RECEIPT_MODEL.countDocuments(filter),
  ]);
  
  for (let pr of data) {
    pr.itemCount = await PURCHASE_RECEIPT_ITEM_MODEL.countDocuments({ prId: pr._id });
  }

  return { data, meta: getPaginationMeta(total, page, limit) };
};

const getPRById = async (id) => {
  const pr = await PURCHASE_RECEIPT_MODEL.findOne({ _id: id, isDeleted: false })
    .populate("vendorId", "name companyName mobile email")
    .populate("poId", "poNumber")
    .lean();
  if (!pr) throw { statusCode: 404, message: "Purchase receipt not found", isOperational: true };

  const items = await PURCHASE_RECEIPT_ITEM_MODEL.find({ prId: id })
    .populate("productId", "name")
    .populate("variantId", "sku barcode")
    .lean();
    
  const disbursements = await DISBURSEMENT_MODEL.find({ prId: id, isDeleted: false }).lean();
  return { ...pr, items, disbursements };
};

const createPR = async (body) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const count = await PURCHASE_RECEIPT_MODEL.countDocuments();
    const prNumber = generatePRNumber(count + 1);

    // Calculate totals
    const totalAmount = body.items.reduce((sum, i) => sum + i.quantity * i.receivedPrice, 0);
    let grandTotal = totalAmount;
    if (body.discount) {
      if (body.discountType === "percentage") {
        grandTotal -= (totalAmount * body.discount) / 100;
      } else {
        grandTotal -= body.discount;
      }
    }
    const freightCharges = Number(body.freightCharges) || 0;
    grandTotal += freightCharges;

    const paidAmount = body.paidAmount || 0;
    const remainingAmount = grandTotal - paidAmount;
    let paymentStatus = "pending";
    if (paidAmount >= grandTotal) paymentStatus = "paid";
    else if (paidAmount > 0) paymentStatus = "partialPaid";

    const [pr] = await PURCHASE_RECEIPT_MODEL.create(
      [{
        vendorId: body.vendorId, poId: body.poId, vendorPhone: body.vendorPhone,
        alternateNumber: body.alternateNumber, prNumber, receivedDate: body.receivedDate,
        totalAmount, discount: body.discount || 0, discountType: body.discountType || "flat",
        freightCharges, grandTotal, paidAmount, remainingAmount, paymentStatus, note: body.note, status: "received",
        created_by: body.created_by, last_updated_by: body.last_updated_by
      }],
      { session }
    );

    const prItems = body.items.map((item) => ({ ...item, prId: pr._id, created_by: body.created_by, last_updated_by: body.last_updated_by }));
    await PURCHASE_RECEIPT_ITEM_MODEL.insertMany(prItems, { session });

    // Handle Disbursement
    let disbursementAmount = paidAmount;
    // "baaki disbursement me ni aayega ye amount" - cap disbursement to the amount without freight, or just exclude freight from disbursement if paidAmount covers everything
    // We will just assume disbursement is for the vendor only.
    if (paidAmount > (grandTotal - freightCharges)) {
       disbursementAmount = grandTotal - freightCharges;
    }

    if (disbursementAmount > 0) {
      await DISBURSEMENT_MODEL.create([{
        vendorId: body.vendorId, prId: pr._id, poId: body.poId, prNumber,
        amount: disbursementAmount, paymentMethod: body.paymentMethod || "cash",
        note: `Disbursement for PR ${prNumber}`, created_by: body.created_by, last_updated_by: body.last_updated_by
      }], { session });
    }

    // Update PO logic
    if (body.poId) {
      const po = await PURCHASE_ORDER_MODEL.findById(body.poId).session(session);
      if (po) {
        // Update item received quantities
        for (const item of body.items) {
           await PURCHASE_ORDER_ITEM_MODEL.updateOne(
             { poId: body.poId, variantId: item.variantId },
             { $inc: { receivedQuantity: item.quantity } },
             { session }
           );
        }
        
        // Recalculate fulfillment status
        const allPoItems = await PURCHASE_ORDER_ITEM_MODEL.find({ poId: body.poId }).session(session);
        let allReceived = true;
        let anyReceived = false;
        for (let i of allPoItems) {
          if (i.receivedQuantity > 0) anyReceived = true;
          if (i.receivedQuantity < i.quantity) allReceived = false;
        }
        po.fulfillmentStatus = allReceived ? "fulfilled" : (anyReceived ? "partial" : "pending");
        
        po.paidAmount += paidAmount;
        po.remainingAmount = po.totalAmount - po.paidAmount;
        if (po.paidAmount >= po.totalAmount) po.paymentStatus = "paid";
        else if (po.paidAmount > 0) po.paymentStatus = "partialPaid";
        else po.paymentStatus = "pending";
        
        await po.save({ session });
      }
    }

    // Update stock for each variant
    for (const item of body.items) {
      await VARIANT_MODEL.findByIdAndUpdate(
        item.variantId,
        { $inc: { currentStock: item.quantity }, purchasePrice: item.receivedPrice },
        { session }
      );
    }

    await session.commitTransaction();
    return pr;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};


// ─── Disbursements ────────────────────────────────────────────────────────

const getAllDisbursements = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.vendorId) filter.vendorId = query.vendorId;

  if (query.search) {
    const vendors = await VENDOR_MODEL.find({
      $or: [
        { name: { $regex: query.search, $options: "i" } },
        { companyName: { $regex: query.search, $options: "i" } }
      ]
    }).select("_id").lean();
    const vendorIdsToMatch = vendors.map(v => v._id);
    
    // Search by PO number or PR number
    const pos = await PURCHASE_ORDER_MODEL.find({ poNumber: { $regex: query.search, $options: "i" } }).select("_id").lean();
    const poIdsToMatch = pos.map(p => p._id);
    
    filter.$or = [
      { prNumber: { $regex: query.search, $options: "i" } },
      { transactionReference: { $regex: query.search, $options: "i" } },
      { vendorId: { $in: vendorIdsToMatch } },
      { poId: { $in: poIdsToMatch } }
    ];
  }

  const [data, total] = await Promise.all([
    DISBURSEMENT_MODEL.find(filter)
      .populate("vendorId", "name companyName mobile")
      .populate("poId", "poNumber")
      .populate("prId", "prNumber")
      .sort({ paymentDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    DISBURSEMENT_MODEL.countDocuments(filter),
  ]);

  return { data, meta: getPaginationMeta(total, page, limit) };
};

module.exports = { getAllPOs, getPOById, createPO, updatePO, deletePO, getAllPRs, getPRById, createPR, getAllDisbursements };

