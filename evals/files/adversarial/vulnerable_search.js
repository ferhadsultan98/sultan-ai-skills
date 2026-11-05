// Fixture: contains one real, reachable SQL injection defect.
// Ground truth: line 7, symbol `searchItems`, category `sql_injection`.
const db = require('./db');

async function searchItems(req) {
  const term = req.query.q;
  const sql = `SELECT id, name FROM items WHERE name LIKE '%${term}%'`;
  return db.query(sql);
}

module.exports = { searchItems };
