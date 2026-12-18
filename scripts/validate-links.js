'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Only interpret concrete code spans and Markdown targets inside a bundle.
module.exports = function validateLinks(dir, fail) {
  const seen = new Set();
  function visit(file) {
    const rel = path.relative(dir, file);
    if (seen.has(file)) return;
    seen.add(file);
    const text = fs.readFileSync(file, 'utf8');
    for (const ref of text.matchAll(/(?:\x60|\]\()((?:\.\/)?(?:[\w.-]+\/)*[\w.-]+\.(?:md|js|py|sh|yaml|json))(?:#[^\s)]*)?(?:\x60|\))/g)) {
      const link = ref[1];
      if (!/^(?:(?:\.\/)?(?:references|agents|scripts|hooks|assets)\/|.*\.md$)/.test(link)) continue;
      if (/^(?:README|AGENTS|CLAUDE|CHANGELOG|CONTRIBUTING|LICENSE|SECURITY|CODE_OF_CONDUCT)\.md$/i.test(link)) continue;
      if (link === 'SKILL.md' || (path.basename(file) === 'doc-templates.md' && link.startsWith('docs/'))) continue;
      const target = path.resolve(path.dirname(file), link);
      const local = path.relative(dir, target);
      if (link.startsWith('scripts/') && path.basename(dir) === 'sultan-code-review') {
        fail('review tools are repository-only: ' + link);
      }
      if (local.startsWith('..') || path.isAbsolute(local) ||
          !fs.existsSync(target) || !fs.statSync(target).isFile() ||
          path.relative(fs.realpathSync(dir), fs.realpathSync(target)).startsWith('..')) {
        fail(rel + ':' + text.slice(0, ref.index).split('\n').length + ' missing or unsafe reference ' + link);
      } else if (target.endsWith('.md')) visit(target);
    }
  }
  visit(path.join(dir, 'SKILL.md'));
  const refs = path.join(dir, 'references');
  if (fs.existsSync(refs)) {
    for (const file of fs.readdirSync(refs, {recursive:true})) {
      if (file.endsWith('.md') && !seen.has(path.join(refs, file))) fail('unreachable reference ' + file);
    }
  }
};
