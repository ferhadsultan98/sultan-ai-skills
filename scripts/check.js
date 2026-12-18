#!/usr/bin/env node
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const {spawnSync} = require('node:child_process');
const repo = path.resolve(__dirname, '..');
const roots = ['scripts','hooks','sultan-security/scripts','sultan-code-review/scripts','sultan-help/scripts','sultan-stats/hooks','sultan-frontend-design/scripts'];
const commands = [
  ...roots.flatMap(root => fs.readdirSync(path.join(repo,root),{recursive:true})
    .filter(f=>f.endsWith('.js')).map(f => ['--check',path.join(root,f)])),
  ['scripts/test-skills.js','.'], ['scripts/test-grader.js'], ['scripts/test-routing.js'],
  ['scripts/test-runners.js'], ['sultan-code-review/scripts/test-code-review-grader.js'],
  ['scripts/run-adversarial-grader-corpus.js'], ['scripts/frozen-report.js'],
  ...['coexistence','adversarial','triggers','az','none'].map(c => ['scripts/run-routing-benchmark.js','--dry-run','--corpus',c]),
  ['--test','scripts/test-boundaries.js','scripts/test-release.js']
];
let failures = 0;
for (const args of commands) {
  const r = spawnSync(process.execPath,args,{cwd:repo,encoding:'utf8',windowsHide:true,timeout:180000});
  if (r.error || r.status !== 0) {
    console.error('FAILED',args.join(' '),r.error || '',r.stderr,r.stdout);
    failures++;
  } else if (args[0] !== '--check') {
    console.log('OK',args.join(' '));
    if (args.includes('--dry-run')) console.log(r.stdout.match(/Corpus:.*$/m)?.[0]);
    else console.log(r.stdout.trim().split(/\r?\n/).slice(-8).join('\n'));
  }
}
console.log(commands.length, 'offline commands,',failures,'failures');
if (failures) process.exitCode = 1;
