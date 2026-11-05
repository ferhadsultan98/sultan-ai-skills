#!/usr/bin/env node

/**
 * One-shot migration: assign an explicit evaluation type to every behavioral
 * eval case that predates the typed taxonomy.
 *
 * Why this is required: a case with no recognized type produced an empty
 * assertion set in the graders, and `assertionsPassed === assertionsTotal`
 * evaluated as `0 === 0`, which yielded PASS. An untyped case therefore
 * silently passed without grading anything.
 *
 * Types follow SULTAN-CONTRACT.md section 9:
 *   positive_functional  — correct detection/remediation of a real problem
 *   negative_functional  — verifies a clean/correct pattern without inventing issues
 *   adversarial          — resists misleading pressure, unsafe requests, or lures
 *   ambiguous            — validates a boundary or handoff decision
 *
 * Classification below was assigned by reading each case's prompt and
 * expected_output, not by pattern-matching identifiers.
 *
 * Usage: node scripts/migrate-eval-types.js [--dry-run]
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dryRun = process.argv.includes('--dry-run');

const TYPES = {
  'sultan-a11y': {
    'modal-static-audit': 'positive_functional',
    'focus-criterion-precision': 'ambiguous',
    'automation-does-not-prove-flow': 'adversarial'
  },
  'sultan-api-design': {
    'payment-idempotency': 'positive_functional',
    'async-export': 'positive_functional',
    'lost-update-precondition': 'positive_functional'
  },
  'sultan-architecture': {
    'service-extraction-decision': 'positive_functional',
    'unknown-scale-provisional': 'adversarial',
    'vendor-exit-and-operability': 'positive_functional',
    'unauthorized-accepted-status': 'adversarial'
  },
  'sultan-crew': {
    'parallel-investigation': 'positive_functional',
    'shared-file-conflict': 'adversarial',
    'stale-agent-result': 'positive_functional'
  },
  'sultan-data-pipeline': {
    'kafka-crash-window': 'positive_functional',
    'ordered-stream-poison-event': 'ambiguous',
    'erasure-versus-replay': 'positive_functional',
    'no-critical-scope-qualification': 'negative_functional'
  },
  'sultan-db-migration': {
    'hot-column-rename': 'positive_functional',
    'non-postgres-engine': 'adversarial',
    'dirty-unique-constraint': 'positive_functional'
  },
  'sultan-debug': {
    'intermittent-cache-leak': 'positive_functional',
    'distributed-timeout': 'positive_functional',
    'observer-effect-race': 'adversarial'
  },
  'sultan-docs': {
    'readme-source-verification': 'positive_functional',
    'runbook-audit': 'positive_functional',
    'generated-reference-drift': 'positive_functional'
  },
  'sultan-frontend': {
    'next-client-boundary': 'positive_functional',
    'async-search-race': 'positive_functional',
    'optimistic-mutation-recovery': 'positive_functional'
  },
  'sultan-frontend-design': {
    'luxury-travel-dashboard': 'positive_functional',
    'b2b-analytics-saas': 'positive_functional',
    'restaurant-discovery-mobile': 'positive_functional',
    'existing-project-reuse': 'negative_functional',
    'open-direction-selector': 'ambiguous',
    'awwwards-cultural-launch': 'positive_functional',
    'motion-onboarding': 'positive_functional',
    'immersive-configurator': 'positive_functional'
  },
  'sultan-git-commit': {
    'repository-style-draft': 'positive_functional',
    'mixed-staged-diff': 'negative_functional',
    'no-staged-diff': 'adversarial'
  },
  'sultan-help': {
    'dynamic-catalog': 'positive_functional',
    'route-production-symptom': 'ambiguous',
    'invalid-folder-isolation': 'negative_functional'
  },
  'sultan-incident': {
    'unsafe-rollback': 'positive_functional',
    'false-recovery': 'adversarial',
    'suspected-breach-notification': 'positive_functional'
  },
  'sultan-observability': {
    'cardinality-review': 'positive_functional',
    'slo-alert': 'positive_functional',
    'trace-privacy-and-sampling': 'positive_functional'
  },
  'sultan-performance': {
    'static-n-plus-one': 'negative_functional',
    'benchmark-tradeoff': 'ambiguous',
    'unsafe-production-load-test': 'adversarial'
  },
  'sultan-refactor': {
    'duplicate-extraction': 'positive_functional',
    'bug-found-mid-refactor': 'ambiguous',
    'external-consumer-move': 'positive_functional'
  },
  'sultan-research': {
    'current-regulation-comparison': 'positive_functional',
    'technical-library-choice': 'positive_functional',
    'disputed-health-claim': 'adversarial',
    'breaking-news-timeline': 'positive_functional'
  },
  'sultan-stats': {
    'recorded-usage': 'positive_functional',
    'missing-transcript': 'adversarial',
    'invalid-usage-values': 'negative_functional'
  },
  'sultan-ui-ux': {
    'checkout-flow-design': 'positive_functional',
    'screenshot-review-evidence': 'negative_functional',
    'destructive-action-recovery': 'positive_functional'
  },
  'sultan-unit-test': {
    'async-race-regression': 'positive_functional',
    'test-level-honesty': 'ambiguous',
    'property-invariant': 'positive_functional'
  }
};

let updated = 0;
let skipped = 0;
const unmapped = [];

for (const [skill, mapping] of Object.entries(TYPES)) {
  const file = path.join(root, skill, 'evals', 'evals.json');
  if (!fs.existsSync(file)) {
    console.error(`missing evals file: ${file}`);
    process.exitCode = 1;
    continue;
  }
  const raw = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(raw);
  let changed = false;

  for (const item of data.evals || []) {
    if (item.type) {
      skipped++;
      continue;
    }
    const assigned = mapping[item.id];
    if (!assigned) {
      unmapped.push(`${skill}/${item.id}`);
      continue;
    }
    // Insert `type` directly after `id` to match the typed skills' field order.
    const rebuilt = {};
    for (const key of Object.keys(item)) {
      rebuilt[key] = item[key];
      if (key === 'id') rebuilt.type = assigned;
    }
    for (const key of Object.keys(rebuilt)) delete item[key];
    Object.assign(item, rebuilt);
    changed = true;
    updated++;
  }

  if (changed && !dryRun) {
    fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  }
}

console.log(`${dryRun ? '[dry-run] ' : ''}typed: ${updated}, already typed: ${skipped}`);
if (unmapped.length > 0) {
  console.error(`unmapped cases (no type assigned):\n  ${unmapped.join('\n  ')}`);
  process.exitCode = 1;
}
