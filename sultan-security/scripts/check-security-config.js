#!/usr/bin/env node

// Deterministic security configuration and lockfile evidence collector for sultan-security.
// Collects configuration posture indicators (lockfile presence, container root user, unpinned actions).
// Note: Output is evidence to inform review; not all findings represent exploitable flaws.

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
const asJson = process.argv.includes('--json');

const evidence = [];

function checkLockfiles() {
  const manifests = [
    { manifest: 'package.json', lockfiles: ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'] },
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
          issue: `Found manifest ${m.manifest} without an associated committed lockfile (${m.lockfiles.join(', ')})`,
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
    const content = fs.readFileSync(dockerfilePath, 'utf8');
    const lines = content.split(/\r?\n/);
    let hasUser = false;
    let hasLatest = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (/^FROM\s+.*:latest\b/i.test(line) || (/^FROM\s+[^:@\s]+$/i.test(line) && !line.includes('scratch'))) {
        hasLatest = true;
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
        hasUser = true;
      }
    }

    if (!hasUser) {
      evidence.push({
        category: 'container',
        item: 'Dockerfile',
        issue: 'No USER directive found in Dockerfile; container runs as root by default',
        status: 'configuration_evidence_collector',
        severity_candidate: 'HARDENING'
      });
    }
  }
}

function checkGithubActions() {
  const workflowsDir = path.join(root, '.github', 'workflows');
  if (fs.existsSync(workflowsDir)) {
    try {
      const files = fs.readdirSync(workflowsDir);
      for (const file of files) {
        if (file.endsWith('.yml') || file.endsWith('.yaml')) {
          const filePath = path.join(workflowsDir, file);
          const content = fs.readFileSync(filePath, 'utf8');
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
      // Ignore unreadable workflow dir
    }
  }
}

checkLockfiles();
checkDockerfiles();
checkGithubActions();

const report = {
  tool: 'sultan-security/check-security-config',
  target: root,
  total_evidence_items: evidence.length,
  items: evidence
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Security configuration check on ${root}: found ${evidence.length} evidence item(s).`);
  for (const item of evidence) {
    console.log(`[${item.severity_candidate}] ${item.item}${item.line ? `:${item.line}` : ''} — ${item.issue}`);
  }
}
