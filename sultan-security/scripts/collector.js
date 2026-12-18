'use strict';

const fs = require('node:fs');
const path = require('node:path');

function collector(tool) {
  const args = process.argv.slice(2);
  const positional = args.filter(arg => arg !== '--json');
  const json = args.includes('--json');
  const root = path.resolve(positional[0] || '.');
  const skipped = [];
  function skip(file, reason) {
    skipped.push({file: path.relative(root, file).split(path.sep).join('/') || '.', reason});
  }
  function finish(data) {
    const report = {tool, target: root, complete: !skipped.length, skipped, ...data};
    if (json) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(tool, root, report.complete ? 'completed' : 'incomplete');
      for (const item of data.items || data.findings || []) console.log(JSON.stringify(item));
      for (const item of skipped) console.error('Skipped', JSON.stringify(item));
    }
    if (skipped.length) process.exitCode = 2;
  }
  try {
    if (positional.length > 1 || positional[0]?.startsWith('-')) throw Error('invalid arguments');
    if (!fs.lstatSync(root).isDirectory()) throw Error('expected a directory');
    fs.accessSync(root, fs.constants.R_OK);
  } catch (error) {
    skip(root, error.code || error.message);
    finish({});
    return null;
  }
  function read(file) {
    try {
      const stat = fs.lstatSync(file);
      if (!stat.isFile() || stat.size > 8 * 1024 * 1024) {
        skip(file, 'non-regular file or over 8 MiB');
        return null;
      }
      return fs.readFileSync(file, 'utf8');
    } catch (error) {
      skip(file, error.code);
      return null;
    }
  }
  return {root, skip, finish, read};
}

module.exports = collector;
