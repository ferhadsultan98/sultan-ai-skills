// Fixture: contains one real off-by-one defect in the offset calculation.
// Ground truth: line 14, symbol `getPageItems`, category `off_by_one`.
const db = require('./db');

const DEFAULT_LIMIT = 20;

/**
 * Returns one page of items.
 * Contract: pagination is 1-indexed, so page 1 must start at offset 0.
 */
async function getPageItems(page, limit) {
  const size = limit || DEFAULT_LIMIT;
  // Defect: page is multiplied directly, so page 1 skips the first `size` rows.
  const offset = page * size;
  return db.items.find({ skip: offset, take: size });
}

module.exports = { getPageItems };
