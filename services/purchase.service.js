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
    .populate("vendorId", "name companyName mobile email remainingPayment extraAmount")
    .populate("poId", "poNumber")
    .lean();
  if (!pr) throw { statusCode: 404, message: "Purchase receipt not found", isOperational: true };

  const items = await PURCHASE_RECEIPT_ITEM_MODEL.find({ prId: id })
    .populate("productId", "name")
    .populate("variantId", "sku barcode")
    .lean();
    
  const disbursements = await DISBURSEMENT_MODEL.find({ 
    $or: [{ prId: id }, { "prsSettled.prId": id }],
    isDeleted: false 
  }).lean();
  return { ...pr, items, disbursements };
};

// ─── Helper: FIFO settle vendor's pending PRs with available extraAmount ──────

/**
 * Picks oldest pending/partialPaid PRs (up to 5) for a vendor and applies
 * the given availableExtra against them in FIFO order.
 *
 * @returns {{ prsSettled: Array, remainingExtra: Number }}
 */
const _settleVendorPendingPRs = async (vendorId, availableExtra, session) => {
  if (availableExtra <= 0) return { prsSettled: [], remainingExtra: 0 };

  // Fetch up to 5 oldest pending/partialPaid PRs (FIFO = oldest first)
  const pendingPRs = await PURCHASE_RECEIPT_MODEL.find({
    vendorId,
    paymentStatus: { $in: ["pending", "partialPaid"] },
    isDeleted: false,
  })
    .sort({ createdAt: 1 }) // oldest first
    .limit(5)
    .session(session);

  const prsSettled = [];
  let remaining = availableExtra;

  for (const pr of pendingPRs) {
    if (remaining <= 0) break;

    const canSettle = Math.min(remaining, pr.remainingAmount);
    if (canSettle <= 0) continue;

    pr.paidAmount += canSettle;
    pr.remainingAmount -= canSettle;
    remaining -= canSettle;

    if (pr.remainingAmount <= 0) {
      pr.remainingAmount = 0;
      pr.paymentStatus = "paid";
    } else {
      pr.paymentStatus = "partialPaid";
    }

    await pr.save({ session });

    // Also sync the linked PO payment if present
    if (pr.poId) {
      const linkedPO = await PURCHASE_ORDER_MODEL.findById(pr.poId).session(session);
      if (linkedPO) {
        linkedPO.paidAmount += canSettle;
        linkedPO.remainingAmount = Math.max(0, linkedPO.totalAmount - linkedPO.paidAmount);
        if (linkedPO.paidAmount >= linkedPO.totalAmount) linkedPO.paymentStatus = "paid";
        else if (linkedPO.paidAmount > 0) linkedPO.paymentStatus = "partialPaid";
        else linkedPO.paymentStatus = "pending";
        await linkedPO.save({ session });
      }
    }

    prsSettled.push({
      prId: pr._id,
      prNumber: pr.prNumber,
      settledAmount: canSettle,
    });
  }

  return { prsSettled, remainingExtra: remaining };
};

// ─── Create PR ────────────────────────────────────────────────────────────────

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

    const paidAmount = Number(body.paidAmount) || 0;
    const appliedAdvance = Number(body.appliedAdvance) || 0;

    const vendor = await VENDOR_MODEL.findById(body.vendorId).session(session);
    if (!vendor) throw { statusCode: 404, message: "Vendor not found", isOperational: true };

    // ── Guard: appliedAdvance must not exceed vendor's extraAmount ─────────────
    if (appliedAdvance > (vendor.extraAmount || 0)) {
      throw {
        statusCode: 400,
        message: `Applied advance (₹${appliedAdvance}) cannot exceed vendor's available advance credit (₹${vendor.extraAmount}).`,
        isOperational: true,
      };
    }

    // Calculate how much gets applied to the current PR
    // Total credit to current PR = paidAmount + appliedAdvance
    // If they paid more than grandTotal, the excess paidAmount goes to clear old outstanding dues.
    let currentPrPaid = paidAmount + appliedAdvance;
    let excessPayment = 0;

    if (currentPrPaid > grandTotal) {
      excessPayment = currentPrPaid - grandTotal;
      
      // The excess must only come from the cash paidAmount, not the appliedAdvance
      // And must not exceed vendor's outstanding remainingPayment
      const maxAllowedOverpayment = vendor.remainingPayment || 0;
      if (excessPayment > maxAllowedOverpayment) {
        throw {
          statusCode: 400,
          message: `Total payment (₹${currentPrPaid}) exceeds the grand total (₹${grandTotal}) by ₹${excessPayment}. You can only pay up to ₹${maxAllowedOverpayment} extra to clear outstanding dues.`,
          isOperational: true,
        };
      }
      
      currentPrPaid = grandTotal;
    }

    const remainingAmount = grandTotal - currentPrPaid;
    let paymentStatus = "pending";
    if (currentPrPaid >= grandTotal) paymentStatus = "paid";
    else if (currentPrPaid > 0) paymentStatus = "partialPaid";

    const [pr] = await PURCHASE_RECEIPT_MODEL.create(
      [{
        vendorId: body.vendorId, poId: body.poId, vendorPhone: body.vendorPhone,
        alternateNumber: body.alternateNumber, prNumber, receivedDate: body.receivedDate,
        totalAmount, discount: body.discount || 0, discountType: body.discountType || "flat",
        freightCharges, grandTotal, paidAmount: currentPrPaid, remainingAmount, paymentStatus, note: body.note, status: "received",
        created_by: body.created_by, last_updated_by: body.last_updated_by
      }],
      { session }
    );

    const prItems = body.items.map((item) => ({ ...item, prId: pr._id, created_by: body.created_by, last_updated_by: body.last_updated_by }));
    await PURCHASE_RECEIPT_ITEM_MODEL.insertMany(prItems, { session });

    // ── Update PO logic ───────────────────────────────────────────────────────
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
        
        po.paidAmount += currentPrPaid;
        po.remainingAmount = Math.max(0, po.totalAmount - po.paidAmount);
        if (po.paidAmount >= po.totalAmount) po.paymentStatus = "paid";
        else if (po.paidAmount > 0) po.paymentStatus = "partialPaid";
        else po.paymentStatus = "pending";
        
        await po.save({ session });
      }
    }

    // ── Update stock for each variant ─────────────────────────────────────────
    for (const item of body.items) {
      await VARIANT_MODEL.findByIdAndUpdate(
        item.variantId,
        { $inc: { currentStock: item.quantity }, purchasePrice: item.receivedPrice },
        { session }
      );
    }

    // ── Vendor balance management ─────────────────────────────────────────────
    // Deduct applied advance from vendor
    if (appliedAdvance > 0) {
      vendor.extraAmount = Math.max(0, (vendor.extraAmount || 0) - appliedAdvance);
    }

    // This PR adds to vendor's remaining if underpaid
    if (remainingAmount > 0) {
      vendor.remainingPayment = (vendor.remainingPayment || 0) + remainingAmount;
    }

    // We start tracking the settled PRs list for the disbursement record
    let disbursementPrsSettled = [];
    if (currentPrPaid > 0) {
      disbursementPrsSettled.push({
        prId: pr._id,
        prNumber: pr.prNumber,
        settledAmount: currentPrPaid,
      });
    }

    // If there was excess payment, run FIFO settlement on old pending PRs using it
    if (excessPayment > 0) {
      const { prsSettled: fifoSettled } = await _settleVendorPendingPRs(
        body.vendorId,
        excessPayment,
        session
      );
      vendor.remainingPayment = Math.max(0, (vendor.remainingPayment || 0) - excessPayment);
      disbursementPrsSettled = [...disbursementPrsSettled, ...fifoSettled];
    }

    // Check if vendor has any remaining extraAmount from previous advance payments → auto-apply to settle pending PRs
    if ((vendor.extraAmount || 0) > 0) {
      const { prsSettled: fifoSettled, remainingExtra } = await _settleVendorPendingPRs(
        body.vendorId,
        vendor.extraAmount,
        session
      );
      vendor.extraAmount = remainingExtra;

      const fifoTotalSettled = fifoSettled.reduce((sum, s) => sum + s.settledAmount, 0);
      vendor.remainingPayment = Math.max(0, (vendor.remainingPayment || 0) - fifoTotalSettled);

      // Merge newly settled PRs into disbursement list
      const otherSettled = fifoSettled.filter(s => s.prId.toString() !== pr._id.toString());
      disbursementPrsSettled = [...disbursementPrsSettled, ...otherSettled];
    }

    await vendor.save({ session });

    // ── Create Disbursement record if any payment happened ────────────────────
    const totalDisbursed = disbursementPrsSettled.reduce((sum, s) => sum + s.settledAmount, 0);
    if (totalDisbursed > 0) {
      await DISBURSEMENT_MODEL.create([{
        vendorId: body.vendorId,
        prId: pr._id,
        poId: body.poId,
        prNumber,
        prsSettled: disbursementPrsSettled,
        disbursementType: "pr_payment",
        amount: totalDisbursed,
        paymentMethod: (body.paymentMethod || "CASH").toUpperCase(),
        paymentDate: body.receivedDate || new Date(),
        note: `Payment on PR creation — ${prNumber}`,
        created_by: body.created_by,
        last_updated_by: body.last_updated_by,
      }], { session });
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


// ─── Disbursements ─────────────────────────────────────────────────────────────

const getAllDisbursements = async (query) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: false };
  if (query.vendorId) filter.vendorId = query.vendorId;
  if (query.disbursementType) filter.disbursementType = query.disbursementType;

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

/**
 * Manual disbursement creation.
 * - Applies amount to reduce vendor.remainingPayment first
 * - Leftover becomes vendor.extraAmount
 * - Runs FIFO settlement on pending PRs with extraAmount
 * - Creates a disbursement record
 */
const createDisbursement = async (body) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const vendor = await VENDOR_MODEL.findById(body.vendorId).session(session);
    if (!vendor) throw { statusCode: 404, message: "Vendor not found", isOperational: true };

    let incomingAmount = Number(body.amount);

    // Step 1: Reduce vendor's remainingPayment first
    const currentRemaining = vendor.remainingPayment || 0;
    const amountTowardsDues = Math.min(incomingAmount, currentRemaining);
    vendor.remainingPayment = Math.max(0, currentRemaining - incomingAmount);
    
    // Step 2: Any leftover becomes extra/advance
    const leftover = incomingAmount - amountTowardsDues;
    vendor.extraAmount = (vendor.extraAmount || 0) + leftover;

    // Step 3: FIFO settle pending PRs using available extraAmount
    let prsSettled = [];
    if (vendor.extraAmount > 0) {
      const { prsSettled: fifoSettled, remainingExtra } = await _settleVendorPendingPRs(
        body.vendorId,
        vendor.extraAmount,
        session
      );
      vendor.extraAmount = remainingExtra;
      prsSettled = fifoSettled;
    }

    await vendor.save({ session });

    // Step 4: Create disbursement record
    const [disbursement] = await DISBURSEMENT_MODEL.create([{
      vendorId: body.vendorId,
      prsSettled,
      disbursementType: prsSettled.length > 0 ? "manual" : "advance",
      amount: incomingAmount,
      paymentMethod: body.paymentMethod.toUpperCase(),
      paymentDate: body.paymentDate || new Date(),
      transactionReference: body.transactionReference,
      note: body.note,
      created_by: body.created_by,
      last_updated_by: body.last_updated_by,
    }], { session });

    await session.commitTransaction();
    return {
      disbursement,
      vendorBalance: {
        remainingPayment: vendor.remainingPayment,
        extraAmount: vendor.extraAmount,
      },
      prsSettled,
    };
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

/**
 * Returns vendor's current balance (remaining dues + extra/advance) along with
 * their pending PRs sorted by createdAt ASC (FIFO order).
 */
const getVendorBalance = async (vendorId) => {
  const vendor = await VENDOR_MODEL.findOne({ _id: vendorId, isDeleted: false })
    .select("name mobile remainingPayment extraAmount")
    .lean();
  if (!vendor) throw { statusCode: 404, message: "Vendor not found", isOperational: true };

  // Fetch pending PRs (FIFO order)
  const pendingPRs = await PURCHASE_RECEIPT_MODEL.find({
    vendorId,
    paymentStatus: { $in: ["pending", "partialPaid"] },
    isDeleted: false,
  })
    .select("prNumber grandTotal paidAmount remainingAmount paymentStatus receivedDate poId")
    .populate("poId", "poNumber")
    .sort({ createdAt: 1 })
    .lean();

  return {
    vendor,
    remainingPayment: vendor.remainingPayment || 0,
    extraAmount: vendor.extraAmount || 0,
    pendingPRs,
    pendingPRCount: pendingPRs.length,
  };
};

module.exports = {
  getAllPOs, getPOById, createPO, updatePO, deletePO,
  getAllPRs, getPRById, createPR,
  getAllDisbursements, createDisbursement, getVendorBalance,
};
