import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLetter, letterText, whatsappLink, officeKind, addressee } from '../public/js/letter.js';
import { sinceText } from '../public/js/format.js';

const base = {
  name: 'രാജു',
  address: 'റോസ് വില്ല, പാലച്ചുവട്',
  ward: 12,
  localBody: { name: 'കാക്കനാട്', kind: 'panchayat' },
  since: { n: 2, unit: 'week' },
  phone: '9847012345',
};
const DATE = new Date(2026, 10, 30);

test('civic problems go to the Secretary, with a copy to the ward member', () => {
  for (const problem of ['streetlight', 'waste', 'road', 'dogs']) {
    const facts = { ...base, problem };
    assert.equal(officeKind(facts), 'localBody');
    const letter = buildLetter(facts, 'ml', DATE);
    assert.deepEqual(letter.to, ['സെക്രട്ടറി', 'കാക്കനാട് ഗ്രാമപഞ്ചായത്ത്']);
    assert.deepEqual(letter.copy, ['വാർഡ് മെമ്പർ, വാർഡ് 12']);
  }
});

test('a town has a councillor, not a member', () => {
  const facts = { ...base, problem: 'road', localBody: { name: 'Aluva', kind: 'municipality' } };
  const letter = buildLetter(facts, 'en', DATE);
  assert.deepEqual(letter.to, ['The Secretary', 'Aluva Municipality']);
  assert.deepEqual(letter.copy, ['Ward Councillor, Ward 12']);
});

test('water goes to the Kerala Water Authority, with a copy to the Secretary', () => {
  const { to, copy } = addressee({ ...base, problem: 'water', leak: true }, 'en');
  assert.deepEqual(to, ['The Assistant Engineer', 'Kerala Water Authority', 'കാക്കനാട് Section']);
  assert.deepEqual(copy, ['The Secretary, കാക്കനാട് Grama Panchayat', 'Ward Member, Ward 12']);
});

test('leak and no supply get different letters', () => {
  const leak = buildLetter({ ...base, problem: 'water', leak: true }, 'en', DATE);
  const dry = buildLetter({ ...base, problem: 'water', leak: false }, 'en', DATE);
  assert.match(leak.subject, /Leaking/);
  assert.match(dry.subject, /Disruption/);
});

test('lost and found go to the police, quoting what was said', () => {
  const lost = buildLetter({ ...base, problem: 'lost', detail: 'black purse at the bus stand', since: { n: 1, unit: 'day' } }, 'ml', DATE);
  assert.deepEqual(lost.to, ['സ്റ്റേഷൻ ഹൗസ് ഓഫീസർ', 'കാക്കനാട് പോലീസ് സ്റ്റേഷൻ']);
  assert.deepEqual(lost.copy, []);
  assert.match(lost.paragraphs[0], /^ഇന്നലെ .*"black purse at the bus stand"/);

  const found = buildLetter({ ...base, problem: 'found', detail: 'a phone', since: { n: 3, unit: 'day' } }, 'en', DATE);
  assert.match(found.paragraphs[0], /^I found an article 3 days ago\. Details: "a phone"\./);
});

test('a Malayalam letter has every part', () => {
  const letter = buildLetter({ ...base, problem: 'streetlight' }, 'ml', DATE);
  assert.equal(letter.subject, 'വാർഡ് 12-ലെ തെരുവുവിളക്ക് പ്രവർത്തിക്കാത്തത് സംബന്ധിച്ച്');
  assert.deepEqual(letter.from, ['രാജു', 'റോസ് വില്ല, പാലച്ചുവട്', 'വാർഡ് 12, കാക്കനാട് ഗ്രാമപഞ്ചായത്ത്', 'ഫോൺ: 9847012345']);
  assert.match(letter.paragraphs[0], /2 ആഴ്ചയായി പ്രവർത്തിക്കുന്നില്ല/);
  assert.match(letter.paragraphs[1], /അപേക്ഷിക്കുന്നു\.$/);
  assert.equal(letter.date, '30/11/2026');
  assert.equal(letter.place, 'കാക്കനാട്');
});

test('the English letter says the same thing', () => {
  const letter = buildLetter({ ...base, problem: 'streetlight' }, 'en', DATE);
  assert.equal(letter.subject, 'Non-functional street light in Ward 12');
  assert.match(letter.paragraphs[0], /has not been working for 2 weeks\./);
  assert.equal(letter.closing, 'Yours faithfully,');
});

test('another problem quotes what was said', () => {
  const letter = buildLetter({ ...base, problem: 'other', detail: 'a tree fell on the lane' }, 'en', DATE);
  assert.match(letter.paragraphs[0], /"a tree fell on the lane"/);
});

test('plain text for WhatsApp holds the whole letter', () => {
  const letter = buildLetter({ ...base, problem: 'waste' }, 'ml', DATE);
  const text = letterText(letter);
  for (const part of ['അയയ്ക്കുന്നത്', 'രാജു', 'സ്വീകർത്താവ്', 'വിഷയം:', 'വിശ്വസ്തതയോടെ', 'തീയതി: 30/11/2026', 'പകർപ്പ്:']) {
    assert.ok(text.includes(part), part);
  }
  const link = whatsappLink(letter);
  assert.ok(link.startsWith('https://wa.me/?text='));
  assert.equal(decodeURIComponent(link.slice('https://wa.me/?text='.length)), text);
});

test('durations read naturally for problems and for events', () => {
  assert.equal(sinceText({ n: 2, unit: 'week' }, 'road', 'ml'), '2 ആഴ്ചയായി');
  assert.equal(sinceText({ n: 1, unit: 'month' }, 'road', 'en'), 'for 1 month');
  assert.equal(sinceText({ n: 0, unit: 'day' }, 'road', 'en'), 'since today');
  assert.equal(sinceText({ n: null, unit: 'day' }, 'road', 'ml'), 'കുറേ ദിവസങ്ങളായി');
  assert.equal(sinceText({ n: 0, unit: 'day' }, 'lost', 'ml'), 'ഇന്ന്');
  assert.equal(sinceText({ n: 2, unit: 'month' }, 'found', 'ml'), '2 മാസം മുമ്പ്');
  assert.equal(sinceText({ n: null, unit: 'week' }, 'lost', 'en'), 'several weeks ago');
  assert.equal(sinceText({ raw: 'from the last rain' }, 'road', 'en'), '(from the last rain)');
});
