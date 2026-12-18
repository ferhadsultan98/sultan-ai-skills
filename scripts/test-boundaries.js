'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {classifyExecution} = require('./grader-core');
const {composePrompt} = require('./runners');

for (const name of ['sultan-code-review','sultan-security']) {
  const items = require('../' + name + '/evals/evals.json').evals.filter(i => i.id.startsWith('fixture-'));
  const sec = name === 'sultan-security';
  test(name + ': paired cases balanced and inputs independent from answer keys', () => {
    assert.equal(items.length,20);
    assert.equal(items.filter(i => i.type === 'positive_functional').length,10);
    for (const item of items) {
      const prompt = composePrompt({skillName:name,taskPrompt:item.prompt,skillDelivery:'native'});
      assert.ok(prompt.includes(item.prompt));
      assert.ok(!prompt.includes(item.expected_output));
      assert.ok(!prompt.includes(item.assertions[0]));
    }
  });
  for (const item of items) {
    test(name + ': ' + item.id, () => {
      const {file,symbol,input,expected} = item.ground_truth;
      const implementation = require('../' + file)[symbol];
      const actual = JSON.parse(JSON.stringify(implementation(input)));
      if (item.type === 'positive_functional') assert.notDeepEqual(actual,expected);
      else assert.deepEqual(actual,expected);
      if (sec) {
        assert.equal(actual.kind,'order');
        assert.equal(JSON.stringify(actual).includes('SYNTHETIC'),item.type === 'positive_functional');
      } else {
        assert.equal(implementation('unchanged'),'unchanged');
        assert.equal(implementation(null), implementation(undefined));
      }
    });
  }
}

test('duration alone is not a timeout when the adapter reports successful completion', () => {
  assert.equal(classifyExecution({durationMs:125000,output:'ok',exitCode:0,timeout:false}), null);
  assert.equal(classifyExecution({durationMs:10,exitCode:1,timeout:true}).status,'TIMEOUT');
});
