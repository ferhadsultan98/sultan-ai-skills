#!/usr/bin/env node
'use strict';

// Static design-slop and craft linter for sultan-frontend-design.
// Reads source files only (no rendering, no network). Findings are evidence for review:
// Floor = must fix, Reflex = needs a written waiver, Finish = polish note.
// Waiver: put `design-lint-allow <rule-id>: <reason of 24+ chars>` on the same or previous line.

const fs = require('fs');
const path = require('path');

const EXTENSIONS = new Set(['.html', '.htm', '.css', '.scss', '.sass', '.less', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.vue', '.svelte', '.astro', '.mdx']);
const IGNORED_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', 'coverage', '.turbo', '.vercel', 'vendor']);
const MARKUP = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.mdx']);
const STYLE = new Set(['.css', '.scss', '.sass', '.less']);
const MAX_BYTES = 1024 * 1024;

const AI_VIOLET_HEX = /#(?:6366f1|4f46e5|4338ca|818cf8|8b5cf6|7c3aed|6d28d9|a78bfa|a855f7|9333ea|c084fc|d946ef)\b/i;
const EMOJI_ICON = /[✨⚡✅❌⭐]|\uD83D[\uDE80\uDD25\uDCA1\uDCC8\uDCCA\uDC4B\uDC4D\uDE4C\uDCAA\uDD12\uDD11\uDCB0\uDCAC]|\uD83C[\uDFAF\uDF89\uDF1F]/;

// Line rules: [id, tier, regex, message, fix, scope]
const LINE_RULES = [
  ['transition-all', 'floor', /\btransition(?:-property)?\s*:\s*all\b|["'`\s]transition-all\b/, 'transition: all animates layout and paint properties by accident', 'list the exact properties (transform, opacity, color)', 'any'],
  ['layout-property-motion', 'floor', /\btransition(?:-property)?\s*:[^;{}]*\b(?:width|height|top|left|right|bottom|margin(?:-\w+)?|padding(?:-\w+)?)\b/, 'transitioning layout properties causes jank and layout shift', 'animate transform/opacity, or grid-template-rows for height', 'any'],
  ['scale-zero', 'floor', /\bscale\(\s*0\s*\)|["'`\s]scale-0\b/, 'entering from scale(0) looks like it appears from nowhere', 'start from scale(0.95-0.97) plus opacity 0', 'any'],
  ['zoom-disabled', 'floor', /user-scalable\s*=\s*["']?(?:no|0)|maximum-scale\s*=\s*["']?1(?:\.0)?\b/i, 'pinch zoom is disabled', 'remove user-scalable/maximum-scale from the viewport meta', 'any'],
  ['positive-tabindex', 'floor', /tabindex\s*=\s*["'{]*\s*[1-9]/i, 'positive tabindex breaks the natural focus order', 'use DOM order and tabindex 0 or -1', 'markup'],
  ['img-missing-alt', 'floor', /<img\b(?![^>]*\balt\s*=)[^>]*>/i, 'image without alt text', 'add alt="" for decorative images or a real description', 'markup'],
  ['autoplay-unmuted', 'floor', /<video\b(?=[^>]*\bautoplay)(?![^>]*\bmuted)[^>]*>/i, 'autoplaying video without muted', 'add muted and playsinline, plus a pause control for loops over 5s', 'markup'],
  ['placeholder-content', 'floor', /lorem ipsum|\b(?:John|Jane) Doe\b|\bAcme(?: Inc| Corp)?\b|\bCard title\b|Description goes here/i, 'placeholder content in delivered work', 'write realistic, product-specific content or a labeled slot', 'any'],
  ['fabricated-metric', 'reflex', /\b\d+(?:\.\d+)?\s?[x×]\s+faster\b|\b99\.9+%\s+uptime\b|\btrusted by\s+[\d,.]+\s*[kKmM+]*\s+(?:teams|companies|users|customers)\b|\bzero downtime\b/i, 'specific-sounding claim that needs a real source', 'use a sourced figure or remove the claim', 'any'],
  ['ai-gradient', 'reflex', /\bfrom-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b[^"'`]*\bto-(?:pink|purple|violet|fuchsia|blue|cyan|indigo)-\d{2,3}\b|\bfrom-(?:blue|cyan)-\d{2,3}\b[^"'`]*\bto-(?:purple|violet|fuchsia)-\d{2,3}\b/, 'purple/blue AI-default gradient', 'solid accent, real imagery, or a data-encoding gradient', 'any'],
  ['gradient-text', 'reflex', /background-clip\s*:\s*text|\bbg-clip-text\b/, 'gradient-filled text', 'hierarchy through size, weight, and position', 'any'],
  ['default-violet-accent', 'reflex', AI_VIOLET_HEX, 'Tailwind default indigo/violet swatch used as a color', 'derive the accent from the product world in OKLCH', 'any'],
  ['viewport-height', 'reflex', /\b100vh\b|["'`\s](?:min-)?h-screen\b/, '100vh jumps under mobile browser chrome', 'use svh for heroes and dvh for app shells', 'any'],
  ['ease-in-ui', 'reflex', /\b(?:transition|animation)(?:-timing-function)?\s*:[^;{}]*\bease-in\b(?!-out)|["'`\s]ease-in\b(?!-out)/, 'ease-in makes UI responses feel sluggish', 'use an ease-out curve and a shorter exit', 'any'],
  ['overshoot-easing', 'reflex', /cubic-bezier\(\s*[\d.]+\s*,\s*-?[\d.]+\s*,\s*[\d.]+\s*,\s*(?:1\.0*[1-9]\d*|[2-9](?:\.\d+)?)\s*\)|["'`\s]animate-bounce\b|\belastic\b|\bback\.out\b/, 'bounce/overshoot easing on UI', 'use an ease-out token; reserve springs with bounce for gestures', 'any'],
  ['emoji-icon', 'reflex', EMOJI_ICON, 'emoji used where an icon or nothing belongs', 'use the project icon set with an accessible name', 'markup'],
  ['tiny-text', 'reflex', /font-size\s*:\s*(?:[0-9]|1[01])(?:\.\d+)?px|["'`\s]text-\[(?:[0-9]|1[01])px\]/, 'text below 12px', 'keep text at 12px or larger (13-14px for labels)', 'any'],
  ['clickable-div', 'reflex', /<(?:div|span)\b[^>]*\bon(?:Click|click)\s*=/, 'clickable div/span lacks native keyboard and role semantics', 'use a button or link element', 'markup'],
  ['outline-removed', 'reflex', /\boutline\s*:\s*(?:none|0)\b|["'`\s]outline-none\b/, 'focus outline removed', 'ensure a visible :focus-visible replacement with 3:1 contrast', 'any'],
  ['placeholder-image-cdn', 'reflex', /\b(?:picsum\.photos|placehold\.co|placeholder\.com|via\.placeholder|dummyimage\.com)\b/i, 'placeholder image service in delivered work', 'use real or licensed assets, or a labeled local fallback', 'any'],
  ['copy-buzzword', 'reflex', /\b(?:seamless(?:ly)?|unleash(?:es|ed)?|revolutioni[sz]e[sd]?|supercharge[sd]?|next-gen(?:eration)?|game-?changer|cutting-edge|elevate your|unlock (?:the|your)|empower(?:s|ing)? (?:your|you|teams))\b/i, 'interchangeable marketing buzzword', 'state the concrete outcome only this product delivers', 'markup'],
  ['learn-more-cta', 'finish', />\s*(?:Learn more|Click here|Submit|Get started)\s*</i, 'generic call-to-action label', 'use verb + object (Book a tasting, Export report)', 'markup'],
  ['huge-z-index', 'finish', /z-index\s*:\s*\d{4,}|["'`\s]z-\[\d{4,}\]/, 'magic z-index value', 'use the z-index scale (10/100/200/300/400/500/600)', 'any'],
  ['idle-loop', 'finish', /["'`\s]animate-(?:pulse|ping|spin)\b|\banimation\s*:[^;{}]*\binfinite\b/, 'infinite animation', 'confirm it encodes live state; otherwise remove it', 'any'],
  ['bare-ease', 'finish', /\b(?:transition|animation)(?:-timing-function)?\s*:[^;{}]*\bease\b(?![-\w])/, 'the browser default ease is a weak curve', 'use a named easing token', 'style'],
  ['hover-lift', 'finish', /["'`\s]hover:-translate-y-/, 'hover lift', 'prefer color/fill changes; lift only primary interactive surfaces', 'any'],
  ['will-change', 'finish', /\bwill-change\s*:\s*(?:transform|opacity|all|auto)/, 'will-change set preemptively', 'add it only after a measured problem, scoped and temporary', 'any'],
];

const CLASS_ATTR = /\b(?:class|className)\s*=\s*(?:\{\s*)?(?:["'`])([^"'`]*)["'`]/g;

function classRules(classes) {
  const tokens = new Set(classes.split(/\s+/).filter(Boolean));
  const has = re => [...tokens].some(t => re.test(t));
  const out = [];
  if (has(/^uppercase$/) && has(/^tracking-(?:wide|wider|widest|\[0?\.(?:0[6-9]|[1-9])\d*em\])$/) && has(/^text-(?:xs|\[1[0-5]px\]|sm)$/)) {
    out.push(['tracked-caps-label', 'reflex', 'tracked uppercase eyebrow/label', 'delete it or set labels in sentence case at 13-14px']);
  }
  if (has(/^border-l-(?:[2-8]|\[\d+px\])$/) && has(/^rounded(?:-(?:md|lg|xl|2xl|3xl|\[\d+px\]))?$/)) {
    out.push(['side-stripe-card', 'reflex', 'thick colored left border on a rounded card', 'use a status icon + text or a tinted well']);
  }
  if (has(/^border(?:-\w+)?$/) && has(/^shadow-(?:lg|xl|2xl)$/)) {
    out.push(['border-plus-wide-shadow', 'reflex', 'border and wide shadow define the same edge', 'use border OR shadow']);
  }
  if (has(/^backdrop-blur/) && has(/^bg-white\/(?:[1-3]?\d)$/)) {
    out.push(['glass-surface', 'finish', 'glass surface', 'keep glass to one elevated layer with a solid fallback']);
  }
  return out;
}

function waived(lines, index, id) {
  const re = new RegExp('design-lint-allow\\s+' + id.replace(/[-]/g, '\\-') + '\\s*:\\s*(.{24,})');
  for (const i of [index, index - 1]) {
    if (i < 0) continue;
    const m = lines[i].match(re);
    if (m && !/^(?:design choice|intentional|by design|ok|fine)\b/i.test(m[1].trim())) return true;
  }
  return false;
}

function scopeMatches(scope, ext) {
  if (scope === 'any') return true;
  if (scope === 'markup') return MARKUP.has(ext);
  if (scope === 'style') return STYLE.has(ext) || MARKUP.has(ext);
  return false;
}

function lintText(text, file) {
  const ext = path.extname(file).toLowerCase();
  const lines = text.split(/\r?\n/);
  const findings = [];
  const add = (id, tier, line, message, fix) => {
    if (!waived(lines, line - 1, id)) findings.push({id, tier, file, line, message, fix});
  };
  lines.forEach((raw, i) => {
    if (/design-lint-allow/.test(raw) && !/[<{;]/.test(raw.replace(/design-lint-allow.*/, ''))) return;
    for (const [id, tier, re, message, fix, scope] of LINE_RULES) {
      if (scopeMatches(scope, ext) && re.test(raw)) add(id, tier, i + 1, message, fix);
    }
    CLASS_ATTR.lastIndex = 0;
    let m;
    while ((m = CLASS_ATTR.exec(raw))) {
      for (const [id, tier, message, fix] of classRules(m[1])) add(id, tier, i + 1, message, fix);
    }
  });

  // File-level rules.
  const hexOutsideTokens = lines.filter(l => !/--[\w-]+\s*:/.test(l) && !/^\s*(?:\/\/|\*|\/\*)/.test(l))
    .reduce((n, l) => n + (l.match(/#[0-9a-f]{3,8}\b/gi) || []).filter(h => [4, 5, 7, 9].includes(h.length)).length, 0);
  if (hexOutsideTokens > 12) {
    add('raw-hex-sprawl', 'reflex', 1, hexOutsideTokens + ' raw hex colors outside token definitions', 'reference semantic tokens (CSS variables / theme) instead of raw values');
  }
  const blurCount = (text.match(/backdrop-filter\s*:\s*blur|["'`\s]backdrop-blur/g) || []).length;
  if (blurCount > 3) add('glass-blanket', 'reflex', 1, blurCount + ' backdrop blurs in one file', 'keep glass to one elevated layer');
  if (MARKUP.has(ext)) {
    const visible = text.replace(/<[^>]+>/g, ' ');
    const dashes = (visible.match(/—/g) || []).length;
    if (dashes >= 8 && dashes > visible.length / 500) add('em-dash-overuse', 'finish', 1, dashes + ' em dashes in visible copy', 'rewrite with periods, commas, or colons');
    const dots = (visible.match(/ · /g) || []).length;
    if (dots >= 3) add('meta-dot-strings', 'reflex', 1, dots + ' middle-dot separators', 'use a sentence or a real list');
    const numbered = (visible.match(/(?:^|\s)0[1-9](?:\s*[./—-]|\s+[A-Z])/g) || []).length;
    if (numbered >= 3) add('numbered-sections', 'reflex', 1, numbered + ' 01/02/03-style labels', 'number only real sequences');
  }
  return findings;
}

function collect(target, files) {
  let stat;
  try { stat = fs.lstatSync(target); } catch { return; }
  if (stat.isSymbolicLink()) return;
  if (stat.isDirectory()) {
    if (IGNORED_DIRS.has(path.basename(target))) return;
    for (const name of fs.readdirSync(target).sort()) collect(path.join(target, name), files);
  } else if (stat.isFile() && EXTENSIONS.has(path.extname(target).toLowerCase()) && stat.size <= MAX_BYTES && !/\.min\./.test(target)) {
    files.push(target);
  }
}

function lintPaths(paths) {
  const files = [];
  for (const p of paths) collect(path.resolve(p), files);
  const findings = [];
  for (const file of files) findings.push(...lintText(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file).split(path.sep).join('/')));
  const order = {floor: 0, reflex: 1, finish: 2};
  findings.sort((a, b) => order[a.tier] - order[b.tier] || a.file.localeCompare(b.file) || a.line - b.line);
  return {files: files.length, findings};
}

function main(argv) {
  const json = argv.includes('--json');
  const strict = argv.includes('--strict');
  const paths = argv.filter(a => !a.startsWith('--'));
  if (paths.length === 0 || argv.includes('--help')) {
    console.log('Usage: design-lint.js <file-or-dir>... [--json] [--strict]');
    return paths.length === 0 && !argv.includes('--help') ? 2 : 0;
  }
  const result = lintPaths(paths);
  const count = tier => result.findings.filter(f => f.tier === tier).length;
  const summary = {files: result.files, floor: count('floor'), reflex: count('reflex'), finish: count('finish')};
  if (json) {
    console.log(JSON.stringify({summary, findings: result.findings}, null, 2));
  } else {
    for (const f of result.findings) console.log(`[${f.tier.toUpperCase()}] ${f.file}:${f.line} ${f.id} - ${f.message}. Fix: ${f.fix}`);
    console.log(`design-lint: ${summary.files} file(s), ${summary.floor} floor, ${summary.reflex} reflex, ${summary.finish} finish.`);
    if (summary.files === 0) console.log('No supported source files found.');
    console.log('Static checks only: contrast, layout, and motion quality still need a rendered review.');
  }
  return summary.floor > 0 || (strict && summary.reflex > 0) ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {lintText, lintPaths, LINE_RULES};
