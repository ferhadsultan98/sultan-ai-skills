#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const merge = require('../hooks/merge-settings');
const {copySkill, skillNames} = require('./runtime-files');
const repo = path.resolve(__dirname, '..');

function digest(file) {
  const stat = fs.lstatSync(file, {throwIfNoEntry: false});
  if (!stat) return null;
  if (stat.isSymbolicLink() || !(stat.isDirectory() || stat.isFile())) throw Error('Unsafe entry: ' + file);
  const hash = crypto.createHash('sha256');
  if (stat.isFile()) hash.update('file\0').update(fs.readFileSync(file));
  else {
    hash.update('dir\0');
    for (const name of fs.readdirSync(file).sort()) hash.update(name + '\0' + digest(path.join(file, name)));
  }
  return hash.digest('hex');
}

function install({root, hooks = false, backup = false, beforeSwap = () => {}}) {
  if (Number(process.versions.node.split('.')[0]) < 20) throw Error('Node.js 20+ required');
  for (const script of ['validate-skills', 'audit-skills']) {
    const audit = script === 'audit-skills';
    const output = cp.execFileSync(process.execPath, [path.join(repo, 'scripts', script + '.js'), repo,
      ...(audit ? ['--json'] : [])], {encoding: 'utf8'});
    if (audit && JSON.parse(output).review_items.length) throw Error('Review unresolved skill audit items');
  }
  fs.mkdirSync(root, {recursive: true, mode: 0o700});
  root = fs.realpathSync(root);
  if (root === path.parse(root).root || root === repo || root === os.homedir()) throw Error('Invalid config root');
  const lock = path.join(root, '.sultan-install.lock');
  fs.mkdirSync(lock);
  let tmp, failedRollback = false;
  const undo = [];
  try {
    tmp = fs.mkdtempSync(path.join(root, '.sultan-stage-'));
    const manifest = '.sultan-manifest.json';
    const old = path.join(root, manifest);
    const previous = digest(old) ? JSON.parse(fs.readFileSync(old, 'utf8')) : {};
    const managed = {...previous.files};
    const plans = [];
    function stage(key, write, track = true) {
      const dst = path.join(root, key);
      const parent = path.dirname(dst);
      if (parent !== root) {
        fs.mkdirSync(parent, {recursive: true});
        if (fs.lstatSync(parent).isSymbolicLink() || fs.realpathSync(parent) !== parent) throw Error('Unsafe parent: ' + parent);
      }
      const current = digest(dst);
      const next = path.join(tmp, 'new', key);
      fs.mkdirSync(path.dirname(next), {recursive: true});
      write(next);
      const hash = digest(next);
      if (track) {
        if (current && current !== hash && current !== previous.files?.[key] && !backup) {
          throw Error('Local or unmanaged files: ' + key + '. Review and retry with --backup-local to preserve a copy.');
        }
        managed[key] = hash;
      }
      if (hash !== current) plans.push({key, next, dst, current});
    }
    const names = skillNames(repo);
    for (const name of names) stage('skills/' + name, f => copySkill(repo, name, f));
    const agents = path.join(repo, 'sultan-crew', 'agents');
    const definitions = fs.readdirSync(agents).filter(n => /^sultan-crew-[a-z]+\.md$/.test(n));
    if (definitions.length !== 4) throw Error('Incomplete Crew agent package');
    for (const name of definitions) stage('agents/' + name, f => fs.copyFileSync(path.join(agents, name), f));
    if (hooks || previous.hooks) {
      for (const file of ['sultan-activation-tracker.js','sultan-statusline.sh']) {
        stage('hooks/' + file, f => fs.copyFileSync(path.join(repo, 'hooks', file), f));
      }
    }
    if (hooks) {
      stage('settings.json', f => {
        const file = path.join(root, 'settings.json');
        const raw = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
        fs.writeFileSync(f, merge(raw, path.join(root, 'hooks')), {mode: 0o600});
      }, false);
    }
    const git = (...args) => cp.spawnSync('git', ['-C', repo, ...args], {encoding:'utf8'}).stdout?.trim();
    const revision = fs.existsSync(path.join(repo,'.git'))
      ? (git('rev-parse','HEAD') || 'local') + (git('status','--porcelain') ? '+working-tree' : '')
      : 'local-' + crypto.createHash('sha256').update(JSON.stringify(managed)).digest('hex').slice(0,12);
    const info = {version: 1, revision, hooks: !!(hooks || previous.hooks), files: managed};
    stage(manifest, f => fs.writeFileSync(f, JSON.stringify(info, null, 2) + '\n'), false);

    // Each old payload stays available until the manifest commits last.
    for (const step of plans) {
      beforeSwap(step.key);
      if (digest(step.dst) !== step.current) throw Error('Concurrent edit: ' + step.key);
      const saved = path.join(tmp, 'old', step.key);
      if (step.current) {
        fs.mkdirSync(path.dirname(saved), {recursive: true});
        fs.renameSync(step.dst, saved);
      }
      undo.push({...step, saved});
      fs.renameSync(step.next, step.dst);
    }
    const oldTree = path.join(tmp, 'old');
    if (backup && fs.existsSync(oldTree)) {
      const backupDir = path.join(root, '.sultan-backup-' + crypto.randomUUID());
      fs.renameSync(oldTree, backupDir);
      console.log('Backup:', backupDir);
    }
    console.log('Installed', names.length, 'skills and', definitions.length, 'agents at', root,
      'revision', revision, 'managed hooks', info.hooks, 'changed entries', plans.length);
  } catch (error) {
    for (const {next, dst, saved, current} of undo.reverse()) {
      try {
        if (fs.existsSync(dst)) fs.renameSync(dst, next);
        if (current) fs.renameSync(saved, dst);
      } catch { failedRollback = true; }
    }
    if (failedRollback) console.error('Recovery files retained:', tmp);
    throw error;
  } finally {
    try {
      if (tmp && !failedRollback) fs.rmSync(tmp, {recursive: true, force: true, maxRetries: 3});
    } finally { fs.rmdirSync(lock); }
  }
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.some(a => !['--hooks','--backup-local'].includes(a))) throw Error('Options: --hooks --backup-local');
    install({root: process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'),
      hooks: args.includes('--hooks'), backup: args.includes('--backup-local')});
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = {install, digest};
