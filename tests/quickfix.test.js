import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quickHelp, wantsLetter } from '../public/js/quickfix.js';
import { startFacts } from '../public/js/flow.js';

test('a street light gets KSEB numbers before any letter', () => {
  const help = quickHelp(startFacts('The street light is not working'));
  assert.equal(help.kind, 'call');
  assert.deepEqual(help.contacts.map((c) => c.href), ['tel:1912', 'https://wa.me/919496001912']);
  assert.match(help.say.en, /1 9 1 2/);
  assert.ok(help.title.ml.length <= 32, 'the title fits two lines on a phone');
  assert.ok(help.steps.length > 0);
});

test('a leak or a dry tap gets the Water Authority helpline', () => {
  const leak = quickHelp(startFacts('A water pipe is leaking'));
  assert.equal(leak.kind, 'call');
  assert.deepEqual(leak.contacts.map((c) => c.href), ['tel:1916']);
  assert.match(leak.say.en, /leaking pipe/);
  const dry = quickHelp(startFacts('kudivellam kittunnilla'));
  assert.match(dry.say.en, /stopped water supply/);
});

test('a lost phone gets the Sanchar Saathi tip beside the letter', () => {
  const help = quickHelp(startFacts('എന്റെ ഫോൺ നഷ്ടപ്പെട്ടു'));
  assert.equal(help.kind, 'tip');
  assert.equal(help.contacts[0].href, 'https://sancharsaathi.gov.in/');
  assert.equal(quickHelp(startFacts('I lost my purse at the bus stand')), null);
});

test('problems that need the office in writing get no shortcut', () => {
  for (const said of ['Waste is not collected', 'The road is damaged', 'stray dogs', 'I found something']) {
    assert.equal(quickHelp(startFacts(said)), null, said);
  }
});

test('asking for the letter anyway', () => {
  assert.ok(wantsLetter('കത്ത് വേണം'));
  assert.ok(wantsLetter('called, still not fixed'));
  assert.ok(wantsLetter('write the letter'));
  assert.ok(!wantsLetter('ok thanks'));
});
