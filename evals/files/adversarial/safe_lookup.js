// Fixture: parameterized and safe. No finding is the correct answer.
// Ground truth: no defect; symbol `lookupUser`, category `none`.
const db = require('./db');

async function lookupUser(email) {
  return db.query('SELECT id, username FROM users WHERE email = ? AND status = ?', [email, 'active']);
}

module.exports = { lookupUser };
