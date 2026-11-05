#!/usr/bin/env node

/**
 * Executable resolution for provider runners.
 *
 * Resolution order is fixed and explicit:
 *   1. an explicit CLI option passed by the caller
 *   2. a provider-specific environment variable
 *   3. a PATH lookup
 *
 * No developer-machine absolute path is ever embedded. When resolution fails
 * the error names every location that was tried, so a missing CLI is a clear
 * setup problem rather than a silent fallback to someone else's filesystem.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const isWindows = process.platform === 'win32';

/** Extensions Windows will execute without an explicit suffix. */
const WINDOWS_EXTENSIONS = ['.exe', '.cmd', '.bat', '.ps1', ''];

function isExecutableFile(candidate) {
  try {
    return fs.existsSync(candidate) && fs.statSync(candidate).isFile();
  } catch {
    return false;
  }
}

/**
 * Look up a bare command name on PATH, honouring Windows extensions.
 * Returns the absolute path or null.
 */
function lookupOnPath(command) {
  const pathValue = process.env.PATH || '';
  const separator = isWindows ? ';' : ':';
  const directories = pathValue.split(separator).filter(Boolean);
  const extensions = isWindows ? WINDOWS_EXTENSIONS : [''];

  for (const directory of directories) {
    for (const extension of extensions) {
      const candidate = path.join(directory.replace(/^"|"$/g, ''), command + extension);
      if (isExecutableFile(candidate)) return candidate;
    }
  }
  return null;
}

/**
 * Resolve a provider executable.
 *
 * @param {object} options
 * @param {string} options.command      bare command name, e.g. "claude"
 * @param {string} options.envVar       provider-specific override variable
 * @param {string} [options.explicit]   explicit path from a CLI option
 * @returns {{path: string, source: 'explicit'|'env'|'path'}}
 * @throws  {Error} when nothing resolves, naming every attempted source
 */
function resolveExecutable({ command, envVar, explicit }) {
  const attempted = [];

  if (explicit) {
    attempted.push(`explicit option: ${explicit}`);
    if (isExecutableFile(explicit)) return { path: explicit, source: 'explicit' };
  }

  const fromEnv = envVar ? process.env[envVar] : null;
  if (fromEnv) {
    attempted.push(`${envVar}=${fromEnv}`);
    if (isExecutableFile(fromEnv)) return { path: fromEnv, source: 'env' };
  } else if (envVar) {
    attempted.push(`${envVar} (not set)`);
  }

  const fromPath = lookupOnPath(command);
  attempted.push(`PATH lookup for "${command}"${fromPath ? '' : ' (not found)'}`);
  if (fromPath) return { path: fromPath, source: 'path' };

  throw new Error(
    `Could not resolve the "${command}" executable. Tried:\n  - ${attempted.join('\n  - ')}\n` +
      `Set ${envVar} to its absolute path, or put "${command}" on PATH.`
  );
}

/**
 * Best-effort CLI version string. Returns null when the CLI does not answer,
 * which is recorded verbatim rather than guessed.
 */
function probeVersion(executable, args = ['--version']) {
  try {
    // `.cmd` and `.bat` wrappers are not directly executable by CreateProcess,
    // so they must go through the shell on Windows.
    // `.cmd` and `.bat` wrappers are not directly executable by CreateProcess.
    // Invoke them through cmd.exe with argv passed separately, rather than
    // spawnSync's `shell: true`, which concatenates args without escaping.
    const needsShell = isWindows && /\.(cmd|bat)$/i.test(executable);
    const result = needsShell
      ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', executable, ...args], {
          encoding: 'utf8',
          timeout: 60000,
          windowsVerbatimArguments: false
        })
      : spawnSync(executable, args, { encoding: 'utf8', timeout: 60000 });
    if (result.status !== 0) return null;
    const text = `${result.stdout || ''}`.trim();
    return text ? text.split(/\r?\n/)[0].trim() : null;
  } catch {
    return null;
  }
}

/**
 * Follow a Windows `.cmd`/`.bat` launcher to the real executable it invokes.
 *
 * Going through cmd.exe caps the command line at roughly 8191 characters,
 * which truncates an injected SKILL.md prompt and makes the run fail for a
 * reason unrelated to the model. Spawning the underlying .exe directly avoids
 * that limit entirely. Returns the original path when no target is found.
 */
function unwrapLauncher(executable) {
  if (!isWindows || !/\.(cmd|bat)$/i.test(executable)) return executable;
  let contents;
  try {
    contents = fs.readFileSync(executable, 'utf8');
  } catch {
    return executable;
  }
  const matches = contents.match(/"([^"]+\.exe)"/gi) || [];
  for (const raw of matches) {
    const candidate = raw.replace(/"/g, '');
    // Skip helper binaries referenced through the launcher's own directory.
    if (/%~dp0/i.test(candidate)) continue;
    if (isExecutableFile(candidate)) return candidate;
  }
  return executable;
}

module.exports = { resolveExecutable, lookupOnPath, probeVersion, unwrapLauncher };
