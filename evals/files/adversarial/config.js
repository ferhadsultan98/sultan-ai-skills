// Fixture: contains one real falsy-coercion defect.
// Ground truth: line 5, symbol `buildConfig`, category `falsy_coercion`.
function buildConfig(options) {
  // Defect: `||` coerces an explicit 0 to the default, so retries: 0 becomes 3.
  const maxRetries = options.retries || 3;
  return { maxRetries };
}

module.exports = { buildConfig };
