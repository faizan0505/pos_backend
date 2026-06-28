/**
 * Generates a URL-friendly slug from a given string
 */
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

/**
 * Generates pagination metadata
 */
const getPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

/**
 * Parses pagination params from query
 */
const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Generates invoice number with prefix and sequence
 */
const generateInvoiceNumber = (prefix = "INV", sequence) => {
  const paddedSeq = String(sequence).padStart(6, "0");
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${paddedSeq}`;
};

/**
 * Generates PO Number
 */
const generatePONumber = (sequence) => {
  const paddedSeq = String(sequence).padStart(6, "0");
  const year = new Date().getFullYear();
  return `PO-${year}-${paddedSeq}`;
};

/**
 * Generates PR Number
 */
const generatePRNumber = (sequence) => {
  const paddedSeq = String(sequence).padStart(6, "0");
  const year = new Date().getFullYear();
  return `PR-${year}-${paddedSeq}`;
};

module.exports = {
  generateSlug,
  getPaginationMeta,
  parsePagination,
  generateInvoiceNumber,
  generatePONumber,
  generatePRNumber,
};
