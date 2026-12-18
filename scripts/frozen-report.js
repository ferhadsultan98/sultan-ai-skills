'use strict';
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..','eval-results');
const source = path.join(root,'claude','native','routing');
const fields = ['CORRECT_PRIMARY','MISSED_ROUTE','MISROUTE','COLLISION'];
function counts(group) {
  const file = path.join(source,'FROZEN-' + group + '-results.jsonl');
  const rows = fs.readFileSync(file,'utf8').trim().split(/\r?\n/).map(JSON.parse);
  assert.equal(new Set(rows.map(r => r.case_id)).size,48);
  const values = fields.map(key => rows.filter(r => r.outcome === key).length);
  assert.equal(values.reduce((a,b)=>a+b,0),48);
  return values;
}
const a = counts('baseline'), b = counts('sultan22');
const table = ['| Outcome | Default | Bundled blocked | Change |','| --- | ---: | ---: | ---: |',
  ...fields.map((key,i) => '| ' + key + ' | ' + a[i] + ' | ' + b[i] + ' | ' + (b[i]-a[i]) + ' |')].join('\n');
const report = path.join(root, 'PHASE-3-STATUS.md');
const old = fs.readFileSync(report,'utf8').replace(/\r\n/g,'\n');
const result = old.replace(/## 3\. Paired comparison[\s\S]+?### Per-case movement/,
  '## 3. Paired comparison\n\n' + table + '\n\n### Per-case movement');
assert.ok(result.includes(table));
if (process.argv.includes('--write')) fs.writeFileSync(report,result);
else assert.equal(old,result,'Frozen counts drifted. Run node scripts/frozen-report.js --write');
console.log(table);
