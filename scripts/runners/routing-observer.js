#!/usr/bin/env node

/**
 * Native skill-routing observation for Claude Code.
 *
 * Observation mechanism (verified against claude 2.1.263)
 * ------------------------------------------------------
 * Claude Code exposes skill selection as a first-class tool call. With
 * `--output-format stream-json --verbose`, every skill the model chooses
 * appears as an assistant `tool_use` block:
 *
 *   {"type":"assistant","message":{"content":[
 *     {"type":"tool_use","name":"Skill","input":{"skill":"sultan-debug","args":"..."}}]}}
 *
 * This is a direct native trace, not a self-report: the event is emitted by the
 * runtime when the skill is actually loaded, and it cannot be produced by the
 * model merely talking about a skill in prose. The prompt never names a skill,
 * never mentions the expected answer, and never asks which skill would be used.
 *
 * The `system`/`init` event separately lists every skill available in the
 * session, which is recorded as proof that all 22 skills were competing.
 */

const { spawn } = require('child_process');
const { resolveExecutable, probeVersion, unwrapLauncher } = require('./resolve-executable');
const { prepareConfigDir, prepareWorkingDir, envFor } = require('./claude-env');

const DEFAULT_MODEL = 'claude-sonnet-5';
const DEFAULT_TIMEOUT_MS = 300000;
const isWindows = process.platform === 'win32';

/**
 * Framing prepended to every routing query.
 *
 * The benchmark runs in an empty working directory so no project instructions
 * leak in. Without this line the model treats the empty directory as the task
 * scope, spends its turn searching for code that is not there, and asks which
 * repository was meant — producing no skill selection at all. That is a
 * measurement artefact, not a routing failure.
 *
 * It states only that the request is hypothetical and that an approach is
 * wanted. It names no skill, hints at no category, and is identical for every
 * case, so it cannot bias which skill is chosen.
 */
const ROUTING_FRAME =
  'The code and context for this request are not in the working directory, so do not search the filesystem and do not ask which ' +
  'repository is meant. Handle the request as stated, using whatever capabilities you would normally use for it.';

let cachedExecutable = null;
let configPrepared = false;

function resolveClaude() {
  if (cachedExecutable) return cachedExecutable;
  const resolved = resolveExecutable({ command: 'claude', envVar: 'SULTAN_CLAUDE_BIN' });
  const direct = unwrapLauncher(resolved.path);
  cachedExecutable = { path: direct, source: resolved.source, version: probeVersion(resolved.path) };
  return cachedExecutable;
}

/**
 * Parse a stream-json transcript into the routing facts we need.
 * Everything here is read from runtime events, never from the model's prose.
 */
function parseTranscript(raw) {
  const skillsInvoked = [];
  const otherTools = [];
  // Tool-use ids the runtime refused. A refused Skill call means the model
  // selected that skill but it never loaded, so it must not be counted as a
  // loaded skill — otherwise a blocked competitor looks like a collision.
  const deniedToolUseIds = new Set();
  let availableSkills = [];
  let finalText = '';
  let sessionModel = null;
  let cliError = null;
  let malformedLines = 0;

  for (const line of String(raw || '').split('\n')) {
    if (!line.trim()) continue;
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      malformedLines++;
      continue;
    }

    if (event.type === 'system' && event.subtype === 'init') {
      if (Array.isArray(event.slash_commands)) availableSkills = event.slash_commands.slice();
      if (event.model) sessionModel = event.model;
    }

    if (event.type === 'system' && event.subtype === 'permission_denied' && event.tool_use_id) {
      deniedToolUseIds.add(event.tool_use_id);
    }

    if (event.type === 'assistant' && event.message && Array.isArray(event.message.content)) {
      for (const block of event.message.content) {
        if (block.type !== 'tool_use') continue;
        if (block.name === 'Skill') {
          const name = block.input && block.input.skill;
          if (name) {
            skillsInvoked.push({
              skill: name,
              tool_use_id: block.id || null,
              args: (block.input.args || '').slice(0, 200)
            });
          }
        } else {
          otherTools.push(block.name);
        }
      }
    }

    if (event.type === 'result') {
      if (typeof event.result === 'string') finalText = event.result;
      if (event.is_error) cliError = event.result || 'CLI reported an error';
    }
  }

  // A selection only counts as loaded when the runtime did not refuse it.
  // Separating the two keeps a blocked competitor out of the collision figures
  // while still recording that the model tried to select it.
  const loadedEntries = skillsInvoked.filter((e) => !e.tool_use_id || !deniedToolUseIds.has(e.tool_use_id));
  const deniedEntries = skillsInvoked.filter((e) => e.tool_use_id && deniedToolUseIds.has(e.tool_use_id));

  // Preserve invocation order while removing repeats of the same skill.
  const ordered = [];
  for (const entry of loadedEntries) {
    if (!ordered.includes(entry.skill)) ordered.push(entry.skill);
  }
  const deniedNames = [];
  for (const entry of deniedEntries) {
    if (!deniedNames.includes(entry.skill) && !ordered.includes(entry.skill)) deniedNames.push(entry.skill);
  }

  return {
    skills_invoked: ordered,
    skills_denied: deniedNames,
    skill_invocations: skillsInvoked,
    other_tools: [...new Set(otherTools)],
    available_skills: availableSkills,
    session_model: sessionModel,
    final_text: finalText,
    cli_error: cliError,
    malformed_lines: malformedLines
  };
}

/**
 * Run one routing query under the native condition.
 *
 * The query is passed exactly as the corpus defines it. No skill is named, no
 * expectation is disclosed, and SKILL.md is never injected — otherwise the
 * native selection mechanism under test would be bypassed.
 */
/**
 * Skills that ship inside the Claude Code binary itself and therefore cannot be
 * removed from the session by configuration. They are content-producing skills
 * that genuinely compete with the Sultan set for the same prompts, unlike the
 * CLI's own commands (`/config`, `/model`, …), which the model does not select
 * as task skills.
 *
 * `--disallowed-tools "Skill(name)"` blocks each one at the tool layer, which
 * is the closest achievable approximation of a Sultan-only condition. This is
 * recorded explicitly rather than presented as a true 22-skill environment.
 */
const BUNDLED_COMPETITORS = [
  'artifact-design',
  'artifact-diagramming',
  'artifact-capabilities',
  'dataviz',
  'deep-research',
  'design-sync',
  'code-review',
  'security-review',
  'debug',
  'verify',
  'simplify',
  'run',
  'init',
  'claude-api',
  'workflow-authoring',
  'update-config',
  'design'
];

function observeRouting({
  query,
  model = DEFAULT_MODEL,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  readableDir = null,
  blockBundledSkills = false
}) {
  return new Promise((resolve) => {
    const startedAt = new Date().toISOString();
    const started = Date.now();

    let executable;
    try {
      executable = resolveClaude();
    } catch (err) {
      resolve({
        status: 'cli_error',
        error: err.message,
        skills_invoked: [],
        available_skills: [],
        duration_ms: Date.now() - started,
        started_at: startedAt
      });
      return;
    }

    let configInfo = null;
    try {
      configInfo = prepareConfigDir({ refresh: !configPrepared });
      configPrepared = true;
    } catch (err) {
      resolve({
        status: 'cli_error',
        error: `isolated config unavailable: ${err.message}`,
        skills_invoked: [],
        available_skills: [],
        duration_ms: Date.now() - started,
        started_at: startedAt
      });
      return;
    }

    const workDir = prepareWorkingDir(configInfo.configDir);
    const args = ['-p', '--model', model, '--output-format', 'stream-json', '--verbose'];
    if (readableDir) args.push('--add-dir', readableDir);
    if (blockBundledSkills) {
      args.push('--disallowed-tools', ...BUNDLED_COMPETITORS.map((name) => `Skill(${name})`));
    }

    const needsShell = isWindows && /\.(cmd|bat)$/i.test(executable.path);
    const command = needsShell ? (process.env.ComSpec || 'cmd.exe') : executable.path;
    const argv = needsShell ? ['/d', '/s', '/c', executable.path, ...args] : args;

    const proc = spawn(command, argv, {
      cwd: workDir,
      windowsHide: true,
      env: envFor(configInfo.configDir)
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    // `proc.kill()` sends SIGTERM, which a busy Claude session on Windows can
    // ignore; the observer then waits on a process that never exits and the
    // recorded duration runs into hours. Escalate to a forced kill so a timed
    // out case is bounded by its timeout rather than by the child's goodwill.
    let killTimer = null;
    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill();
      killTimer = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch {
          /* already gone */
        }
      }, 10000);
    }, timeoutMs);

    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.stdin.on('error', () => {});
    proc.stdin.end(`${ROUTING_FRAME}\n\n${query}`);

    const finish = (exitCode) => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      const parsed = parseTranscript(stdout);

      let status = 'ok';
      if (timedOut) status = 'timeout';
      else if (parsed.cli_error) status = 'cli_error';
      else if (exitCode !== 0) status = 'cli_error';

      resolve({
        status,
        error: parsed.cli_error || (stderr.trim() || null),
        exit_code: exitCode,
        timeout: timedOut,
        duration_ms: Date.now() - started,
        started_at: startedAt,
        cli_name: 'claude',
        cli_version: executable.version,
        requested_model: model,
        session_model: parsed.session_model,
        skills_invoked: parsed.skills_invoked,
        skills_denied: parsed.skills_denied,
        skill_invocations: parsed.skill_invocations,
        other_tools: parsed.other_tools,
        available_skills: parsed.available_skills,
        malformed_lines: parsed.malformed_lines,
        final_text: parsed.final_text.slice(0, 400),
        config_dir: configInfo.configDir,
        skills_installed: configInfo.skillsInstalled,
        bundled_skills_blocked: blockBundledSkills,
        blocked_skill_names: blockBundledSkills ? BUNDLED_COMPETITORS.slice() : []
      });
    };

    proc.on('close', (code) => finish(code));
    proc.on('error', (err) => {
      stderr += err.message;
      finish(null);
    });
  });
}

module.exports = {
  observeRouting,
  parseTranscript,
  ROUTING_FRAME,
  BUNDLED_COMPETITORS,
  DEFAULT_MODEL,
  DEFAULT_TIMEOUT_MS
};
