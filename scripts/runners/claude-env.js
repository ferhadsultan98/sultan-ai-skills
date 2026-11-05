#!/usr/bin/env node

/**
 * Isolated Claude config directory for evaluation runs.
 *
 * Why this exists
 * ---------------
 * Claude Code merges the user's own `~/.claude/CLAUDE.md` into every session.
 * On this machine that file imposes a hard response-length and language
 * constraint, which overrides each skill's output contract: the model loads
 * the skill correctly but is then told to answer in two short sentences, so
 * none of the contract's structural markers ever appear.
 *
 * Measuring a skill through that filter measures the user's preferences, not
 * the skill. An eval run therefore uses a dedicated CLAUDE_CONFIG_DIR that
 * contains:
 *
 *   - the repository's skills, copied fresh on every run
 *   - a neutral CLAUDE.md that imposes no formatting constraints
 *   - the user's existing credentials, so authentication still works
 *
 * The user's real `~/.claude` is never modified. Nothing is written back to it.
 *
 * A second problem this solves: the globally installed copy of the skills can
 * be an older version than the repository (on this machine sultan-security was
 * installed at 46 lines against a 116-line repository version, and the
 * references/ directory was missing entirely). Copying from the repository on
 * every run guarantees the evaluation measures the code under test.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..');

/** Files copied from the real config so the isolated one can authenticate. */
const CREDENTIAL_FILES = ['.credentials.json', '.claude.json'];

const NEUTRAL_CLAUDE_MD = `# Evaluation harness instructions

This config directory is used for automated skill evaluation runs.

No global response-length, language, or formatting preferences apply here.
When a skill defines an output contract, follow that contract exactly and
verbatim, including every required section and its full structure.
`;

function realConfigDir() {
  return process.env.SULTAN_REAL_CLAUDE_CONFIG || path.join(os.homedir(), '.claude');
}

/**
 * Build (or refresh) the isolated config directory and return its path.
 *
 * @param {object}  [options]
 * @param {string}  [options.dir]      where to place it; defaults to a temp dir
 * @param {boolean} [options.refresh]  re-copy skills even if the dir exists
 */
function prepareConfigDir({ dir = null, refresh = true } = {}) {
  const configDir =
    dir ||
    process.env.SULTAN_EVAL_CONFIG_DIR ||
    path.join(os.tmpdir(), 'sultan-eval-config');

  fs.mkdirSync(configDir, { recursive: true });

  // Neutral project instructions replace the user's own constraints.
  fs.writeFileSync(path.join(configDir, 'CLAUDE.md'), NEUTRAL_CLAUDE_MD, 'utf8');

  // Empty settings: no hooks, no statusline, no inherited overrides.
  fs.writeFileSync(path.join(configDir, 'settings.json'), '{}\n', 'utf8');

  // Credentials are copied, never generated or logged.
  //
  // They are re-copied on every call rather than only on first use: Claude
  // refreshes its OAuth token inside whichever config directory it runs in, so
  // a copy taken once goes stale while the real one stays valid, and every
  // later run fails with "OAuth session expired". Taking the newer of the two
  // each time keeps the isolated config usable across long benchmark runs.
  const source = realConfigDir();
  const copiedCredentials = [];
  for (const file of CREDENTIAL_FILES) {
    const from = path.join(source, file);
    if (!fs.existsSync(from)) continue;
    // Always take the real config's copy. It is the one `claude auth login`
    // and the CLI's own refresh keep current; the isolated copy only ages.
    fs.copyFileSync(from, path.join(configDir, file));
    copiedCredentials.push(file);
  }

  // Skills come from the repository, not from whatever is globally installed.
  const skillsDir = path.join(configDir, 'skills');
  if (refresh && fs.existsSync(skillsDir)) fs.rmSync(skillsDir, { recursive: true, force: true });
  fs.mkdirSync(skillsDir, { recursive: true });

  const installed = [];
  for (const entry of fs.readdirSync(repoRoot)) {
    if (!entry.startsWith('sultan-')) continue;
    const from = path.join(repoRoot, entry);
    if (!fs.statSync(from).isDirectory()) continue;
    if (!fs.existsSync(path.join(from, 'SKILL.md'))) continue;
    fs.cpSync(from, path.join(skillsDir, entry), { recursive: true });
    installed.push(entry);
  }

  return {
    configDir,
    skillsInstalled: installed.length,
    skills: installed,
    credentialsCopied: copiedCredentials.length > 0,
    sourceConfigDir: source
  };
}

/**
 * Environment overrides for a child Claude process.
 * Returns a plain object suitable for spawn's `env`.
 */
function envFor(configDir) {
  return { ...process.env, CLAUDE_CONFIG_DIR: configDir };
}

/**
 * A working directory for eval runs that contains the neutral CLAUDE.md and
 * nothing else, so no project-level instructions from the repository (or any
 * parent directory) reach the model. Fixture files are addressed by the
 * repository-relative paths quoted in each prompt, which the grader verifies
 * against the repository itself, so the child process does not need to run
 * inside the repository.
 */
function prepareWorkingDir(configDir) {
  const workDir = path.join(configDir, 'cwd');
  fs.mkdirSync(workDir, { recursive: true });
  fs.writeFileSync(path.join(workDir, 'CLAUDE.md'), NEUTRAL_CLAUDE_MD, 'utf8');
  return workDir;
}

module.exports = {
  prepareConfigDir,
  prepareWorkingDir,
  envFor,
  NEUTRAL_CLAUDE_MD,
  CREDENTIAL_FILES
};
