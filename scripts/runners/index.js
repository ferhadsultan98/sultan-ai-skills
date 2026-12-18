#!/usr/bin/env node

/**
 * Provider registry and prompt composition.
 *
 * Graders never see a provider: they receive the normalized shape produced
 * here, so grading stays provider-independent.
 *
 * Skill delivery is declared by the caller before execution and carried
 * through to the result. It is never inferred afterwards from what the model
 * happened to say.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const claude = require('./claude');
const agy = require('./agy');

const repoRoot = path.resolve(__dirname, '..', '..');

const PROVIDERS = { claude, agy };

const DELIVERIES = ['native', 'prompt_injected', 'none'];

/**
 * Scope framing shared by both skill-bearing conditions.
 *
 * Many eval cases carry their code inline in the prompt rather than in a
 * fixture file. Without this line the model treats the granted directory as
 * the review target, searches it for code that is not there, and answers "no
 * findings" — a measurement artefact, not a model failure. Stating the scope
 * keeps the two delivery conditions comparable; it carries no skill content
 * and no hint about the answer.
 */
const SELF_CONTAINED_NOTE =
  'Review scope: the code quoted in this request. When it quotes a file path and line, treat that as the location to cite; ' +
  'otherwise review the snippet as given. Do not search the filesystem for additional code.';

function getProvider(name) {
  const provider = PROVIDERS[name];
  if (!provider) {
    throw new Error(`Unknown provider "${name}". Available: ${Object.keys(PROVIDERS).join(', ')}`);
  }
  return provider;
}

/**
 * Compose the prompt for one eval case under a given delivery condition.
 *
 * native          — name the skill and give the task; the host loads SKILL.md.
 * prompt_injected — paste SKILL.md (and an optional reference) before the task.
 * none            — control arm: the task alone, with no skill context.
 */
function composePrompt({ skillName, taskPrompt, skillDelivery, referenceFile = null }) {
  if (skillDelivery === 'none') return taskPrompt;

  if (skillDelivery === 'native') {
    // The skill is invoked by name; its body must not be pasted in, otherwise
    // the condition silently becomes prompt injection.
    //
    // The scope line is not skill content: it tells the model that the case is
    // self-contained. Without it, a case whose code lives in the prompt sends
    // the model searching the granted directory for a file that does not
    // exist, which produces spurious no-findings answers and long timeouts.
    // The same framing is implicit in prompt_injected, where SKILL.md and the
    // task arrive together as one self-contained document.
    return `/${skillName}\n\n${SELF_CONTAINED_NOTE}\n\n${taskPrompt}`;
  }

  if (skillDelivery === 'prompt_injected') {
    const skillPath = path.join(repoRoot, skillName, 'SKILL.md');
    if (!fs.existsSync(skillPath)) {
      throw new Error(`Cannot inject missing skill file: ${skillPath}`);
    }
    let context = fs.readFileSync(skillPath, 'utf8');
    if (referenceFile) {
      const refPath = path.join(repoRoot, skillName, 'references', referenceFile);
      if (fs.existsSync(refPath)) {
        context += `\n\n---\n## Progressive Domain Reference: ${referenceFile}\n${fs.readFileSync(refPath, 'utf8')}\n---`;
      }
    }
    return `${context.trim()}\n\n${SELF_CONTAINED_NOTE}\n\nUser Request to Review:\n${taskPrompt}`;
  }

  throw new Error(`Unknown skill delivery "${skillDelivery}". Allowed: ${DELIVERIES.join(', ')}`);
}

/**
 * Execute one eval case against one provider under one delivery condition.
 * Returns the normalized provider shape plus the case/skill metadata that
 * every stored run record must carry.
 */
async function execute({
  provider: providerName,
  model,
  skillName,
  skillDelivery,
  taskPrompt,
  referenceFile = null,
  evalCaseId = null,
  executablePath = null,
  cwd = repoRoot,
  timeoutMs
}) {
  if (!DELIVERIES.includes(skillDelivery)) {
    throw new Error(`Unknown skill delivery "${skillDelivery}". Allowed: ${DELIVERIES.join(', ')}`);
  }

  if (!/^sultan-[a-z0-9-]+$/.test(skillName) || (referenceFile && !/^[a-z0-9-]+\.md$/.test(referenceFile))) {
    throw Error('Invalid skill or reference name');
  }
  const provider = getProvider(providerName);
  const prompt = composePrompt({ skillName, taskPrompt, skillDelivery, referenceFile });

  const scratch = providerName === 'agy' ? fs.mkdtempSync(path.join(os.tmpdir(),'sultan-agy-')) : null;
  let result;
  try {
    result = await provider.run({
      prompt,
      model: model || provider.defaultModel,
      skillDelivery,
      executablePath,
      cwd: scratch || cwd,
      timeoutMs
    });
  } finally {
    if (scratch) fs.rmSync(scratch, {recursive:true,force:true,maxRetries:3});
  }

  return {
    ...result,
    skill_name: skillName,
    eval_case_id: evalCaseId,
    reference_file: referenceFile
  };
}

/**
 * Adapt a normalized provider result into the shape the graders expect.
 * Keeping this in one place is what makes the graders provider-independent.
 */
function toGraderInput(result) {
  return {
    output: result.stdout,
    error: result.stderr || null,
    exitCode: result.status === 'ok' ? 0 : (result.exit_code === 0 ? 1 : result.exit_code ?? 1),
    timeout: Boolean(result.timeout),
    durationMs: result.duration_ms
  };
}

module.exports = {
  PROVIDERS,
  DELIVERIES,
  getProvider,
  composePrompt,
  execute,
  toGraderInput,
  repoRoot
};
