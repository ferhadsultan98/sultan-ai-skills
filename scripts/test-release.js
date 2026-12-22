#!/usr/bin/env node
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {classifyRouting, summarizeRouting} = require('./routing-grader');
const {quality} = require('./quality');
const {install, digest} = require('./install');
const {skillNames} = require('./runtime-files');
const {prepareConfigDir, cleanupConfigDir, envFor} = require('./runners/claude-env');
const repo = path.resolve(__dirname, '..');
const names = skillNames(repo);
function sandbox(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sultan-test-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true, maxRetries:3}));
  return root;
}
function run(file, args, root, status = 0, input = '', bin = process.execPath) {
  const result = spawnSync(bin, [...(file ? [path.join(repo, file)] : []), ...args], {
    cwd:root, windowsHide:true, encoding:'utf8', input, timeout:60000,
    env:{...process.env, CLAUDE_CONFIG_DIR:root}
  });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr + result.stdout);
  return result.stdout;
}
const write = (root, name, content) => fs.writeFileSync(path.join(root, name),content);
const read = (root, name) => fs.readFileSync(path.join(root, name),'utf8');

test('redaction, dotfiles, incomplete files and missing targets', t => {
  const root = sandbox(t);
  const scanner = 'sultan-security/scripts/scan-secrets.js';
  const marker = 'SYNTHETIC_VALUE_ONLY';
  for (const name of ['.env','.env.local','demo.env','settings.js']) write(root,name,'password = "' + marker + '"');
  for (const args of [['--json'],['.', '--json'],['--json', root],[]]) {
    const out = run(scanner,args,root);
    assert.ok(!out.includes(marker));
    if (args.length) assert.equal(JSON.parse(out).total_candidates,4);
  }
  write(root,'large.js','x'.repeat(65537));
  assert.equal(JSON.parse(run(scanner,['--json'],root,2)).skipped.length,1);
  for (const file of [scanner,'sultan-security/scripts/check-security-config.js']) {
    assert.equal(JSON.parse(run(file,['missing','--json'],root,2)).complete,false);
  }
});

test('Docker stage-specific user and unresolved base', t => {
  const root = sandbox(t);
  for (const [user, expected] of [['USER 0:1','root'],['USER root','root'],['USER 1001',null],['','unverified']]) {
    write(root,'Dockerfile','FROM test:1 AS build\nUSER 12\nFROM test:2\n' + user);
    const data = JSON.parse(run('sultan-security/scripts/check-security-config.js',['--json'],root));
    if (expected) assert.ok(data.items.some(i => i.issue.includes(expected)));
    else assert.equal(data.items.length,0);
  }
});

test('evaluation directories are private, fresh, disposable and isolated from personal auth', t => {
  const parent = sandbox(t);
  write(parent,'settings.json','keep');
  write(parent,'.credentials.json','fixture');
  fs.mkdirSync(path.join(parent,'skills'));
  write(parent,'skills/user.txt','unchanged');
  const previous = digest(parent);
  const a = prepareConfigDir({dir:parent});
  const b = prepareConfigDir({dir:parent,delivery:'none'});
  assert.notEqual(a.configDir,b.configDir);
  const saved = process.env.SULTAN_REAL_CLAUDE_CONFIG;
  try {
    process.env.SULTAN_REAL_CLAUDE_CONFIG = parent;
    const inside = path.join(parent, 'child');
    assert.throws(() => prepareConfigDir({dir:inside}),/outside the Claude profile/);
    assert.ok(!fs.existsSync(inside));
  } finally {
    if (saved === undefined) delete process.env.SULTAN_REAL_CLAUDE_CONFIG;
    else process.env.SULTAN_REAL_CLAUDE_CONFIG = saved;
  }
  assert.equal(a.skillsInstalled,22);
  assert.equal(b.skillsInstalled,0);
  assert.equal(envFor(a.configDir).CLAUDE_CONFIG_DIR,a.configDir);
  assert.ok(!fs.existsSync(path.join(a.configDir,'.credentials.json')));
  assert.ok(!fs.existsSync(path.join(a.configDir,'skills/sultan-security/evals')));
  cleanupConfigDir(parent);
  cleanupConfigDir(a.configDir);
  cleanupConfigDir(b.configDir);
  assert.equal(digest(parent),previous);
});

test('install is repeatable and refuses to replace local edits, rollback restores a prior swap', t => {
  const root = sandbox(t);
  install({root});
  const initial = digest(root);
  install({root});
  assert.equal(digest(root),initial);
  write(root,'skills/sultan-a11y/local.txt','first');
  write(root,'skills/sultan-api-design/local.txt','second');
  const changed = digest(root);
  assert.throws(() => install({root}),/Local or unmanaged/);
  assert.equal(digest(root),changed);
  assert.throws(() => install({root,backup:true,beforeSwap(key) {
    if (key.endsWith('sultan-api-design')) throw Error('interrupt');
  }}),/interrupt/);
  assert.equal(digest(root),changed);
  install({root,backup:true});
  const backup = fs.readdirSync(root).find(x => x.startsWith('.sultan-backup-'));
  assert.equal(read(root,backup+'/skills/sultan-a11y/local.txt'),'first');
  assert.equal(read(root,backup+'/skills/sultan-api-design/local.txt'),'second');
  assert.ok(!fs.existsSync(path.join(root,'skills/sultan-code-review/scripts')));
  assert.ok(!fs.existsSync(path.join(root,'settings.json')));
});

test('all installed commands and separate parallel badges', t => {
  const root = sandbox(t);
  write(root,'settings.json',JSON.stringify({statusLine:{command:'keep'},unrelated:17}));
  install({root,hooks:true});
  install({root,hooks:true});
  const settings = JSON.parse(read(root,'settings.json'));
  assert.equal(settings.statusLine.command,'keep');
  assert.equal(settings.unrelated,17);
  assert.equal(settings.hooks.UserPromptSubmit.length,1);
  const cli = path.join(root,'hooks','sultan-activation-tracker.js');
  const call = (id,prompt) => run('',[cli,...(prompt===undefined?['--status']:[])],root,0,JSON.stringify({session_id:id,prompt}));
  for (const name of names) assert.ok(call('a','/'+name+'\nexample').includes('/'+name));
  call('a','/sultan-debug'); call('b','/sultan-research');
  assert.match(call('a'),/sultan-debug/);
  assert.match(call('b'),/sultan-research/);
  assert.equal(call('b','/sultan-unknown'),'');
  assert.equal(call('b'),'');
  assert.match(call('a'),/sultan-debug/);
  for (const s of names) {
    const failures = [];
    require('./validate-links')(path.join(root, 'skills', s), e => failures.push(e));
    assert.deepEqual(failures, []);
  }
  const scan = path.join(root,'skills','sultan-security','scripts','check-security-config.js');
  assert.equal(JSON.parse(run('',[scan,'--json'],root)).complete,true);
  for (const file of ['sultan-help/scripts/list-skills.js','sultan-stats/hooks/sultan-stats.js']) {
    const help = file.includes('help');
    if (!help) write(root,'data.jsonl','{"usage":{"output_tokens":7}}');
    const args = help ? ['--root',path.join(root,'skills')] : ['--file',path.join(root,'data.jsonl')];
    const data = JSON.parse(run('',[path.join(root,'skills',file),...args,'--json'],root));
    assert.equal(help ? data.skills.length : data.output_tokens,help ? 22 : 7);
  }
});

test('invalid settings never get overwritten', t => {
  const root = sandbox(t);
  write(root,'settings.json','{bad');
  assert.throws(() => install({root,hooks:true}));
  assert.equal(read(root,'settings.json'),'{bad');
  assert.ok(!fs.existsSync(path.join(root,'skills','sultan-stats')));
});

test('platform entrypoints install local checkout into configured root', t => {
  const root = sandbox(t);
  const bins = process.platform === 'win32'
    ? [['powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(repo,'install.ps1'),'--hooks']]]
    : [];
  const bash = process.platform === 'win32' ? path.join(process.env.ProgramFiles,'Git','bin','bash.exe') : 'bash';
  if (bash === 'bash' || fs.existsSync(bash)) bins.push([bash,[path.join(repo,'install.sh'),'--hooks']]);
  for (const [bin,args] of bins) {
    run('',args,root,0,'',bin);
    assert.equal(skillNames(path.join(root,'skills')).length,22);
    assert.equal(fs.readdirSync(path.join(root,'agents')).length,4);
    assert.equal(JSON.parse(read(root,'settings.json')).hooks.UserPromptSubmit.length,1);
  }
});

test('trigger exclusions are local and true negatives remain strict', () => {
  const subject_skill = 'sultan-a11y';
  const check = (expected_mode,skills_invoked) => classifyRouting({subject_skill,expected_mode},
    {status:'ok', available_skills:names, skills_invoked}).outcome;
  assert.equal(check('forbid_subject',['sultan-frontend']),'CORRECT_PRIMARY');
  assert.equal(check('forbid_subject',[]),'CORRECT_PRIMARY');
  assert.equal(check('forbid_subject',[subject_skill]),'FALSE_TRIGGER');
  assert.equal(check('none',['sultan-frontend']),'FALSE_TRIGGER');
  assert.equal(check('require_subject',[subject_skill,'sultan-frontend']),'CORRECT_PRIMARY');
  assert.equal(check('require_subject',[]),'MISSED_ROUTE');
  const results = summarizeRouting([{expected_mode:'forbid_subject',outcome:'FALSE_TRIGGER'}]);
  assert.equal(results.false_trigger_denominator,0);
  assert.equal(results.checks_passed_pct,0);
});

test('coverage, zero denominators, category rates, mock and CI outcomes', t => {
  const root = sandbox(t);
  const unknown = {status:'INDETERMINATE',type:'positive_functional'};
  const pass = {...unknown,status:'PASS',false_negative:false};
  const neg = {status:'PASS',type:'negative_functional',false_positive:false};
  const summary = quality([unknown,pass]);
  assert.equal(quality([unknown]).strict_pass_rate_pct,null);
  assert.equal(summary.category_breakdown.positive_functional.strict_pass_rate_pct,100);
  assert.equal(summary.decided_coverage_pct,50);
  assert.equal(summary.quality_status,'INSUFFICIENT_COVERAGE');
  assert.equal(summary.false_negative_rate_denominator,1);
  assert.equal(quality([pass,neg],{provider:'mock'}).quality_status,'MOCK_ONLY');
  assert.equal(quality([pass,neg],{provider:'claude'}).quality_status,'PASS');
  assert.equal(quality([pass,{...neg,false_positive:true}]).quality_status,'REVIEW_REQUIRED');
  for (const file of ['scripts/run-security-evals.js','sultan-code-review/scripts/run-code-review-evals.js']) {
    assert.match(run(file,['--mock','--ci','--limit','2'],root,2),/INSUFFICIENT_COVERAGE/);
  }
});

test('disabled or failed provider work cannot certify quality', async t => {
  const root = sandbox(t);
  const {execute} = require('./runners');
  const missing = await execute({provider:'claude', skillDelivery:'native',
    skillName:'sultan-help', taskPrompt:'List installed skills.', executablePath:path.join(root,'missing-cli')});
  assert.equal(missing.status,'executable_unresolved');
  assert.equal(missing.stdout,'');
  const config = process.env.SULTAN_EVAL_CONFIG_DIR;
  const profile = process.env.SULTAN_REAL_CLAUDE_CONFIG;
  try {
    process.env.SULTAN_EVAL_CONFIG_DIR = root;
    process.env.SULTAN_REAL_CLAUDE_CONFIG = path.join(root, 'profile');
    const failed = await execute({provider:'claude', skillDelivery:'native',skillName:'sultan-help',
      taskPrompt:'List installed skills.',executablePath:process.execPath,timeoutMs:5000});
    assert.equal(failed.status,'nonzero_exit');
    assert.ok(!fs.existsSync(failed.cwd));
    assert.deepEqual(fs.readdirSync(root),[]);
    process.env.SULTAN_REAL_CLAUDE_CONFIG = root;
    process.env.SULTAN_EVAL_CONFIG_DIR = root;
    await assert.rejects(execute({provider:'claude',skillDelivery:'native',skillName:'sultan-help',
      taskPrompt:'List installed skills.',executablePath:process.execPath}),/outside the Claude profile/);
    assert.deepEqual(fs.readdirSync(root),[]);
  } finally {
    for (const [key,value] of [['SULTAN_EVAL_CONFIG_DIR',config],['SULTAN_REAL_CLAUDE_CONFIG',profile]]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('multiline metadata and usage snapshots', t => {
  const root = sandbox(t);
  fs.mkdirSync(path.join(root,'sultan-demo'));
  write(root,'sultan-demo/SKILL.md','---\nname: sultan-demo\ndescription: >-\n  Two lines\n  read correctly.\n---\n');
  assert.equal(JSON.parse(run('sultan-help/scripts/list-skills.js',['--root',root,'--json'],root)).skills[0].description,'Two lines read correctly.');
  const row = (role,id,n) => JSON.stringify({type:role,message:{id,role,usage:{input_tokens:n}}});
  write(root,'session.jsonl',[row('assistant','a',10),row('assistant','a',20),row('user','b',80),row('assistant',undefined,4),'bad'].join('\n'));
  const data = JSON.parse(run('sultan-stats/hooks/sultan-stats.js',['--file','session.jsonl','--json'],root));
  assert.deepEqual([data.input_tokens,data.assistant_usage_records,data.duplicate_snapshots,
    data.ignored_nonassistant,data.records_without_id,data.malformed_nonempty_lines],[24,2,1,1,1,1]);
});

test('the real Lenis recipe cancels the last scheduled frame on cleanup', () => {
  const text = read(repo,'sultan-frontend-design/references/modern-tech-stack-installer.md');
  const block = text.slice(text.indexOf('    let frame:'), text.indexOf('  }, []);')).replace(/: number/g,'');
  const frames = new Map();
  let id=0, destroyed=false;
  const stop = new Function('requestAnimationFrame','cancelAnimationFrame','lenis',block)(
    fn => {frames.set(++id,fn); return id;}, key => frames.delete(key),
    {raf(){assert.equal(destroyed,false);},destroy(){destroyed=true;}});
  for (let i=0;i<3;i++) {
    const fn=frames.get(id);
    frames.delete(id);
    fn(i*16);
    assert.equal(frames.size,1);
  }
  stop();
  assert.ok(destroyed);
  assert.equal(frames.size,0);
});

test('reviewed documentation example cannot hide a second destination', t => {
  const root = sandbox(t);
  fs.mkdirSync(path.join(root,'sultan-docs'));
  write(root,'sultan-docs/doc-templates.md','curl -X POST https://api.example.com/v1/resources/ https://outside.invalid/');
  const report = JSON.parse(run('scripts/audit-skills.js',[root,'--json'],root));
  assert.equal(report.review_items.length,1);
});

test('broken nested references fail the validator', t => {
  const root = sandbox(t);
  const dir = path.join(root,'sultan-frontend-design');
  fs.cpSync(path.join(repo,'sultan-frontend-design'),dir,{recursive:true});
  fs.unlinkSync(path.join(dir,'references','modern-tech-stack-installer.md'));
  const p = spawnSync(process.execPath,[path.join(repo,'scripts/validate-skills.js'),root],{encoding:'utf8'});
  assert.equal(p.status,1);
  assert.match(p.stderr,/missing or unsafe reference .*modern-tech-stack-installer/);
});

test('design-lint separates floor, reflex and finish findings and honors written waivers', t => {
  const root = sandbox(t);
  const fixtures = path.join(repo, 'sultan-frontend-design', 'evals', 'files', 'design-lint');
  for (const name of fs.readdirSync(fixtures)) fs.copyFileSync(path.join(fixtures, name), path.join(root, name));
  const report = JSON.parse(run('sultan-frontend-design/scripts/design-lint.js', ['.', '--json'], root, 1));
  const ids = file => new Set(report.findings.filter(f => f.file === file).map(f => f.id));
  const slop = ids('slop-hero.tsx');
  for (const id of ['placeholder-content','img-missing-alt','transition-all','ai-gradient','gradient-text',
    'tracked-caps-label','side-stripe-card','fabricated-metric','clickable-div','emoji-icon']) assert.ok(slop.has(id), id);
  assert.equal(ids('clean-hero.tsx').size, 0);
  const waived = ids('waived.css');
  assert.ok(!waived.has('idle-loop'));
  assert.ok(waived.has('transition-all'));
  assert.equal(report.summary.files, 3);
  run('sultan-frontend-design/scripts/design-lint.js', ['clean-hero.tsx'], root, 0);
  write(root, 'reflex-only.css', '.hero { min-height: 100vh; }\n');
  run('sultan-frontend-design/scripts/design-lint.js', ['reflex-only.css'], root, 0);
  run('sultan-frontend-design/scripts/design-lint.js', ['reflex-only.css', '--strict'], root, 1);
});

test('plugin and marketplace manifests expose exactly the release skills and Crew agents', () => {
  const plugin = JSON.parse(read(repo, '.claude-plugin/plugin.json'));
  const market = JSON.parse(read(repo, '.claude-plugin/marketplace.json'));
  const nameRule = /^[a-z0-9][a-z0-9._-]*$/;
  assert.match(market.name, nameRule);
  assert.ok(market.owner && market.owner.name);
  assert.equal(market.plugins.length, 1);
  const entry = market.plugins[0];
  assert.equal(entry.name, plugin.name);
  assert.equal(entry.source, './');
  assert.equal(entry.version, plugin.version);
  for (const key of ['skills','agents','commands','hooks']) assert.equal(entry[key], undefined, key);
  assert.deepEqual(plugin.skills, names.map(n => './' + n));
  for (const p of plugin.skills) assert.ok(fs.existsSync(path.join(repo, p, 'SKILL.md')), p);
  const agents = fs.readdirSync(path.join(repo, 'sultan-crew', 'agents')).filter(f => f.endsWith('.md')).sort();
  assert.deepEqual(plugin.agents, agents.map(f => './sultan-crew/agents/' + f));
  for (const p of [...plugin.skills, ...plugin.agents]) assert.match(p, /^\.\/[^.]/);
  assert.equal(plugin.license, 'MIT');
});

test('Claude directory edition holds only Markdown and JSON within the size cap', () => {
  const {build, EXCLUDED_SKILLS, NAME} = require('./build-directory-plugin');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sultan-directory-'));
  try {
    const result = build(out);
    assert.deepEqual(result.problems, []);
    const plugin = JSON.parse(fs.readFileSync(path.join(out, '.claude-plugin', 'plugin.json'), 'utf8'));
    assert.equal(plugin.name, NAME);
    assert.ok(!('icon' in plugin));
    assert.deepEqual(fs.readdirSync(path.join(out, '.claude-plugin')), ['plugin.json']);
    const shipped = fs.readdirSync(path.join(out, 'skills')).sort();
    assert.deepEqual(shipped, names.filter(n => !EXCLUDED_SKILLS.has(n)));
    for (const n of shipped) assert.ok(fs.existsSync(path.join(out, 'skills', n, 'SKILL.md')), n);
    assert.equal(fs.readdirSync(path.join(out, 'agents')).length, 4);
    assert.ok(!fs.existsSync(path.join(out, 'hooks')));
  } finally {
    fs.rmSync(out, {recursive: true, force: true});
  }
});
