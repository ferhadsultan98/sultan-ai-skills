#!/usr/bin/env node

/**
 * Claude Code provider runner.
 *
 * Verified CLI surface (claude 2.1.263, `claude --help`):
 *   -p, --print                 non-interactive output
 *   --model <alias|full-name>   e.g. "sonnet", "opus", "claude-sonnet-5"
 *   --output-format <format>    "text" | "json" | "stream-json"
 *   --disable-slash-commands    disables all skills (used for the control arm)
 *   --settings <file-or-json>   additional settings
 *
 * Skill delivery conditions this runner supports:
 *   native          — skills resolve from the user's skills directory; the
 *                     prompt names the skill and SKILL.md is NOT pasted in.
 *   prompt_injected — SKILL.md (plus a reference) is pasted into the prompt,
 *                     mirroring the original agy harness.
 *   none            — control arm: skills disabled, no skill text supplied.
 */

const { spawn } = require('child_process');
const { resolveExecutable, probeVersion, unwrapLauncher } = require('./resolve-executable');
const { prepareConfigDir, prepareWorkingDir, envFor } = require('./claude-env');

const PROVIDER = 'claude';
const DEFAULT_COMMAND = 'claude';
const ENV_VAR = 'SULTAN_CLAUDE_BIN';
const DEFAULT_MODEL = 'sonnet';
const DEFAULT_TIMEOUT_MS = 180000;

const isWindows = process.platform === 'win32';

let cached = null;
// The isolated config is rebuilt once per process, then reused across cases.
let isolatedConfigPrepared = false;

function resolve(explicitPath) {
  if (cached && cached.explicit === explicitPath) return cached;
  const resolved = resolveExecutable({
    command: DEFAULT_COMMAND,
    envVar: ENV_VAR,
    explicit: explicitPath
  });
  // Follow a Windows .cmd launcher to the real executable so long prompts are
  // not capped by cmd.exe's command-line limit. Claude receives the prompt on
  // stdin, but the same unwrapping keeps spawning uniform across providers.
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

/**
 * Build the argv for one non-interactive invocation.
 * The prompt is passed via stdin, not argv, so long skill text cannot hit the
 * command-line length limit or be mangled by shell quoting.
 */
function buildArgs({ model, skillDelivery, readableDir }) {
  const args = ['-p', '--model', model, '--output-format', 'json'];
  if (readableDir) {
    // The child runs in a neutral working directory, so the repository must be
    // granted explicitly for cases whose prompts cite real fixture files.
    args.push('--add-dir', readableDir);
  }
  if (skillDelivery === 'none') {
    // Control arm: the skill must not be reachable at all.
    args.push('--disable-slash-commands');
  }
  return args;
}

/**
 * Execute one prompt.
 *
 * @returns {Promise<object>} the normalized provider result shape
 */
function run({
  prompt,
  model = DEFAULT_MODEL,
  skillDelivery = 'native',
  executablePath = null,
  cwd = process.cwd(),
  timeoutMs = DEFAULT_TIMEOUT_MS
}) {
  return new Promise((resolve_) => {
    const startedAt = new Date().toISOString();
    const started = Date.now();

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
    }
    if (!resolved) return;

    // `cwd` is the caller's repository root: grant read access to it so
    // fixture-backed prompts can resolve the files they cite.
    const args = buildArgs({ model, skillDelivery, readableDir: cwd });
    const needsShell = isWindows && /\.(cmd|bat)$/i.test(resolved.path);
    const command = needsShell ? (process.env.ComSpec || 'cmd.exe') : resolved.path;
    const argv = needsShell ? ['/d', '/s', '/c', resolved.path, ...args] : args;

    // Run against an isolated config directory: the repository's skills plus a
    // neutral CLAUDE.md, so the user's own global response constraints do not
    // suppress the skill's output contract and a stale globally installed copy
    // of a skill is never the thing being measured. See claude-env.js.
    let configInfo = null;
    let stderrPrefix = '';
    try {
      configInfo = prepareConfigDir({ refresh: !isolatedConfigPrepared });
      isolatedConfigPrepared = true;
    } catch (err) {
      stderrPrefix = `isolated config unavailable: ${err.message}`;
    }

    // The child also runs in a neutral working directory, so no project-level
    // CLAUDE.md from the repository or a parent directory reaches the model.
    const effectiveCwd = configInfo ? prepareWorkingDir(configInfo.configDir) : cwd;

    const proc = spawn(command, argv, {
      cwd: effectiveCwd,
      windowsHide: true,
      env: configInfo ? envFor(configInfo.configDir) : process.env
    });

    let stdout = '';
    let stderr = stderrPrefix ? `${stderrPrefix}\n` : '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill();
    }, timeoutMs);

    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });

    proc.stdin.on('error', () => { /* the child may exit before stdin drains */ });
    proc.stdin.end(prompt);

    const finish = (exitCode, spawnError) => {
      clearTimeout(timer);

      // `--output-format json` wraps the answer in an envelope. Unwrap it so
      // graders receive the model text, and surface the CLI's own error flag
      // rather than treating an auth failure as a model answer.
      let text = stdout.trim();
      let cliError = null;
      let resolvedModelVersion = null;
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          if (parsed.is_error) cliError = parsed.result || 'CLI reported an error';
          if (typeof parsed.result === 'string') text = parsed.result;
          // Record a backend model identifier only when the CLI actually
          // reports one. It is never inferred.
          const usage = parsed.modelUsage && Object.keys(parsed.modelUsage);
          if (usage && usage.length > 0) resolvedModelVersion = usage[0];
        }
      } catch {
        // Non-JSON output is kept verbatim.
      }

      let status = 'ok';
      if (timedOut) status = 'timeout';
      else if (spawnError) status = 'spawn_error';
      else if (cliError) status = 'cli_error';
      else if (exitCode !== 0) status = 'nonzero_exit';
      else if (!text) status = 'empty_output';

      resolve_({
        provider: PROVIDER,
        requested_model: model,
        resolved_model_version: resolvedModelVersion,
        executable: resolved.path,
        executable_source: resolved.source,
        cli_name: DEFAULT_COMMAND,
        cli_version: resolved.version,
        skill_delivery: skillDelivery,
        prompt,
        cwd: effectiveCwd,
        stdout: text,
        stderr: cliError ? `${stderr}\n${cliError}`.trim() : stderr.trim(),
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
  supportedDeliveries: ['native', 'prompt_injected', 'none'],
  resolve,
  run
};
