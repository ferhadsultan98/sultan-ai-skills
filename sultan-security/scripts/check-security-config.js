#!/usr/bin/env node

// Deterministic security configuration and lockfile evidence collector for sultan-security.
// Collects configuration posture indicators (lockfile presence, container root user, unpinned actions).
// Note: Output is evidence to inform review; not all findings represent exploitable flaws.

const fs = require('fs');
const path = require('path');

const ctx = require('./collector')('sultan-security/check-security-config');
if (!ctx) return;
const {root, skip, finish, read} = ctx;

const evidence = [];

function checkLockfiles() {
  const manifests = [
    { manifest: 'package.json', lockfiles: ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb'] },
    { manifest: 'requirements.txt', lockfiles: ['requirements.lock', 'Pipfile.lock', 'poetry.lock'] },
    { manifest: 'Cargo.toml', lockfiles: ['Cargo.lock'] },
    { manifest: 'go.mod', lockfiles: ['go.sum'] }
  ];

  for (const m of manifests) {
    const manifestPath = path.join(root, m.manifest);
    if (fs.existsSync(manifestPath)) {
      const hasLock = m.lockfiles.some((lf) => fs.existsSync(path.join(root, lf)));
      if (!hasLock) {
        evidence.push({
          category: 'supply_chain',
          item: m.manifest,
          issue: `Found manifest ${m.manifest} without a recognized local lockfile (${m.lockfiles.join(', ')})`,
          status: 'configuration_evidence_collector',
          severity_candidate: 'HARDENING'
        });
      }
    }
  }
}

function checkDockerfiles() {
  const dockerfilePath = path.join(root, 'Dockerfile');
  if (fs.existsSync(dockerfilePath)) {
    const content = read(dockerfilePath);
    if (content === null) return;
    const lines = content.split(/\r?\n/);
    let user = null, alias;
    const stages = new Map();

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const stage = /^FROM\s+(?:--\S+\s+)*(\S+)(?:\s+AS\s+(\S+))?/i.exec(line);
      if (stage) {
        user = stages.get(stage[1].toLowerCase()) ?? null;
        if (stage[2]) stages.set(stage[2].toLowerCase(), user);
        alias = stage[2]?.toLowerCase();
      }
      if (/^FROM\s+.*:latest\b/i.test(line) || (/^FROM\s+[^:@\s]+$/i.test(line) && !line.includes('scratch'))) {
        evidence.push({
          category: 'container',
          item: 'Dockerfile',
          line: i + 1,
          issue: 'Base image uses unpinned :latest or omitted tag instead of immutable digest/version',
          status: 'configuration_evidence_collector',
          severity_candidate: 'HARDENING'
        });
      }
      if (/^USER\s+/i.test(line)) {
        user = line.split(/\s+/)[1].split(':')[0];
        if (alias) stages.set(alias, user);
      }
    }

    if (!user || /^(?:root|0+)$/.test(user) || user.includes("$")) {
      evidence.push({
        category: 'container',
        item: 'Dockerfile',
        issue: user && !user.includes("$") ? 'Final stage explicitly selects root' : 'Final user unverified. Check base image and runtime configuration',
        status: 'configuration_evidence_collector',
        severity_candidate: 'HARDENING'
      });
    }
  }
}

function checkGithubActions() {
  const workflowsDir = path.join(root, '.github', 'workflows');
  if (fs.existsSync(workflowsDir)) {
    if (['.github', '.github/workflows'].some(dir => fs.lstatSync(path.join(root, dir)).isSymbolicLink())) return skip(workflowsDir, 'symbolic link');
    try {
      const files = fs.readdirSync(workflowsDir);
      for (const file of files) {
        if (file.endsWith('.yml') || file.endsWith('.yaml')) {
          const filePath = path.join(workflowsDir, file);
          const content = read(filePath);
          if (content === null) continue;
          const lines = content.split(/\r?\n/);
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (/uses:\s*[^@\s]+@(main|master)\b/i.test(line)) {
              evidence.push({
                category: 'ci_cd',
                item: path.join('.github', 'workflows', file).split(path.sep).join('/'),
                line: i + 1,
                issue: 'GitHub Action pinned to mutable branch tag (@main/@master) instead of commit SHA',
                status: 'configuration_evidence_collector',
                severity_candidate: 'HARDENING'
              });
            }
          }
        }
      }
    } catch (err) {
      skip(workflowsDir, err.code);
    }
  }
}

checkLockfiles();
checkDockerfiles();
checkGithubActions();

finish({total_evidence_items: evidence.length, items: evidence, scope: 'Root manifests, root Dockerfile and GitHub workflows only.'});
