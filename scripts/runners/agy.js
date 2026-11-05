#!/usr/bin/env node

/**
 * Antigravity (agy) provider runner — the Gemini portability path.
 *
 * Verified CLI surface (agy 1.2.5):
 *   -p <prompt>                 non-interactive prompt
 *   --model <name>              e.g. "gemini-3.8-flash-low"
 *   --output-format <format>    "text"
 *
 * agy has no native Sultan-skill mechanism, so the only supported delivery is
 * `prompt_injected`. This is a property of the provider, not a configuration
 * choice, and it is recorded explicitly so the two providers are never compared
 * as if they had received the skill the same way.
 */

const { spawn } = require('child_process');
const { resolveExecutable, probeVersion, unwrapLauncher } = require('./resolve-executable');

const PROVIDER = 'agy';
const DEFAULT_COMMAND = 'agy';
const ENV_VAR = 'SULTAN_AGY_BIN';
const DEFAULT_MODEL = 'gemini-3.8-flash-low';
const DEFAULT_TIMEOUT_MS = 180000;

const isWindows = process.platform === 'win32';

let cached = null;

function resolve(explicitPath) {
  if (cached && cached.explicit === explicitPath) return cached;
  const resolved = resolveExecutable({
    command: DEFAULT_COMMAND,
    envVar: ENV_VAR,
    explicit: explicitPath
  });
  // agy is reached through a .cmd launcher on Windows. Prompts carrying an
  // injected SKILL.md exceed cmd.exe's ~8191-character command line, so the
  // launcher is followed to the real .exe and spawned directly.
  const direct = unwrapLauncher(resolved.path);
  cached = {
    explicit: explicitPath,
    path: direct,
    launcher: direct === resolved.path ? null : resolved.path,
    source: resolved.source,
    version: probeVersion(resolved.path)
  };
  return cached;
}

function run({
  prompt,
  model = DEFAULT_MODEL,
  skillDelivery = 'prompt_injected',
  executablePath = null,
  cwd = process.cwd(),
  timeoutMs = DEFAULT_TIMEOUT_MS
}) {
  return new Promise((resolve_) => {
    const startedAt = new Date().toISOString();
    const started = Date.now();

    // `none` is the control arm: the task prompt is sent with no skill context.
    // It needs no provider feature, so agy supports it. `native` genuinely does
    // not exist here and is refused rather than silently downgraded.
    if (skillDelivery === 'native') {
      resolve_({
        provider: PROVIDER,
        requested_model: model,
        resolved_model_version: null,
        executable: null,
        executable_source: null,
        cli_name: DEFAULT_COMMAND,
        cli_version: null,
        skill_delivery: skillDelivery,
        prompt,
        cwd,
        stdout: '',
        stderr: 'agy has no native Sultan-skill loading mechanism; use prompt_injected.',
        exit_code: null,
        duration_ms: Date.now() - started,
        started_at: startedAt,
        timeout: false,
        status: 'unsupported_delivery'
      });
      return;
    }

    let resolved;
    try {
      resolved = resolve(executablePath);
    } catch (err) {
      resolve_({
        provider: PROVIDER,
        requested_model: model,
        resolved_model_version: null,
        executable: null,
        executable_source: null,
        cli_name: DEFAULT_COMMAND,
        cli_version: null,
        skill_delivery: skillDelivery,
        prompt,
        cwd,
        stdout: '',
        stderr: err.message,
        exit_code: null,
        duration_ms: Date.now() - started,
        started_at: startedAt,
        timeout: false,
        status: 'executable_unresolved'
      });
      return;
    }

    const args = ['-p', prompt, '--model', model, '--output-format', 'text'];
    const needsShell = isWindows && /\.(cmd|bat)$/i.test(resolved.path);
    const command = needsShell ? (process.env.ComSpec || 'cmd.exe') : resolved.path;
    const argv = needsShell ? ['/d', '/s', '/c', resolved.path, ...args] : args;

    const proc = spawn(command, argv, { cwd, windowsHide: true });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill();
    }, timeoutMs);

    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });

    const finish = (exitCode, spawnError) => {
      clearTimeout(timer);
      const text = stdout.trim();

      let status = 'ok';
      if (timedOut) status = 'timeout';
      else if (spawnError) status = 'spawn_error';
      else if (exitCode !== 0) status = 'nonzero_exit';
      else if (!text) status = 'empty_output';

      resolve_({
        provider: PROVIDER,
        requested_model: model,
        // agy does not report a backend model version; it is never invented.
        resolved_model_version: null,
        executable: resolved.path,
        executable_source: resolved.source,
        cli_name: DEFAULT_COMMAND,
        cli_version: resolved.version,
        skill_delivery: skillDelivery,
        prompt,
        cwd,
        stdout: text,
        stderr: stderr.trim(),
        exit_code: exitCode,
        duration_ms: Date.now() - started,
        started_at: startedAt,
        timeout: timedOut,
        status
      });
    };

    proc.on('close', (code) => finish(code, null));
    proc.on('error', (err) => {
      stderr += err.message;
      finish(null, err);
    });
  });
}

module.exports = {
  provider: PROVIDER,
  defaultModel: DEFAULT_MODEL,
  // `native` is absent by design: agy has no Sultan-skill loading mechanism.
  supportedDeliveries: ['prompt_injected', 'none'],
  resolve,
  run
};
