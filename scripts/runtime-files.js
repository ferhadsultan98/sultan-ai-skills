'use strict';

const fs = require('node:fs');
const path = require('node:path');

function skillNames(root) {
  return fs.readdirSync(root).filter(n => /^sultan-[a-z0-9-]+$/.test(n)).sort();
}

function copySkill(root, name, target) {
  if (!/^sultan-[a-z0-9-]+$/.test(name)) throw Error('Invalid package name');
  const source = path.join(root, name);
  fs.cpSync(source, target, {recursive: true, errorOnExist: true, force: false,
    filter(file) {
      const rel = path.relative(source, file).split(path.sep).join('/');
      if (rel === 'evals' || (rel === 'scripts' && name === 'sultan-code-review')) return false;
      if (fs.lstatSync(file).isSymbolicLink()) throw Error('Unexpected link in ' + name);
      return true;
    }});
}

module.exports = {skillNames, copySkill};
