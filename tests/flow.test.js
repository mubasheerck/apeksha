import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  startFacts, nextField, applyAnswer, chooseProblem, clearField, question, ack, summaryRows,
  readBack, fieldMentioned, progress, ASK_ORDER,
} from '../public/js/flow.js';

// Answer every question in turn, as a person would, and return the facts.
function converse(first, answers) {
  let facts = startFacts(first);
  const asked = [];
  for (let field = nextField(facts); field; field = nextField(facts)) {
    asked.push(field);
    const res = applyAnswer(facts, field, answers[field]);
    assert.ok(res.ok, `answer for ${field} was not accepted: ${answers[field]}`);
    facts = res.facts;
    assert.ok(asked.length < 20, 'conversation did not end');
  }
  return { facts, asked };
}

const PERSON = {
  name: 'എന്റെ പേര് രാജു',
  address: 'റോസ് വില്ല, പാലച്ചുവട്',
  ward: 'പന്ത്രണ്ട്',
  localBody: 'കാക്കനാട്',
  since: 'രണ്ടാഴ്ചയായി',
  phone: '98470 12345',
};

test('asks the six details in order when the sentence only names the problem', () => {
  const { facts, asked } = converse('The street light is not working', PERSON);
  assert.deepEqual(asked, ASK_ORDER);
  assert.deepEqual(facts, {
    said: 'The street light is not working',
    problem: 'streetlight',
    name: 'രാജു',
    address: 'റോസ് വില്ല, പാലച്ചുവട്',
    ward: 12,
    localBody: { name: 'കാക്കനാട്', kind: 'panchayat' },
    since: { n: 2, unit: 'week' },
    phone: '9847012345',
  });
});

test('does not ask what the first sentence already said', () => {
  const { asked } = converse('കാക്കനാട് പഞ്ചായത്ത് വാർഡ് 12-ൽ മാലിന്യം രണ്ടാഴ്ചയായി എടുക്കുന്നില്ല', PERSON);
  assert.deepEqual(asked, ['name', 'address', 'phone']);
});

test('an answer that carries extra facts fills them in', () => {
  let facts = startFacts('road is damaged');
  facts = applyAnswer(facts, 'name', 'Anu').facts;
  facts = applyAnswer(facts, 'address', 'Rose Villa, ward 5, Kakkanad panchayat').facts;
  assert.equal(facts.ward, 5);
  assert.deepEqual(facts.localBody, { name: 'Kakkanad', kind: 'panchayat' });
  assert.equal(nextField(facts), 'since');
});

test('asks what the problem is when the first sentence is unclear', () => {
  const facts = startFacts('hello there');
  assert.equal(nextField(facts), 'problem');
  const res = applyAnswer(facts, 'problem', 'waste is not collected for 3 days');
  assert.ok(res.ok);
  assert.equal(res.facts.problem, 'waste');
  assert.deepEqual(res.facts.since, { n: 3, unit: 'day' });
});

test('an unclear problem on the second try is written as said', () => {
  const facts = startFacts('hello');
  assert.equal(applyAnswer(facts, 'problem', 'a tree fell on the lane', 0).ok, false);
  const res = applyAnswer(facts, 'problem', 'a tree fell on the lane', 1);
  assert.ok(res.ok);
  assert.equal(res.facts.problem, 'other');
  assert.equal(res.facts.detail, 'a tree fell on the lane');
  assert.equal(nextField(res.facts), 'name');
});

test('lost and found ask what it was, unless the sentence already said', () => {
  assert.equal(nextField(startFacts('I found something')), 'detail');
  const said = startFacts('I lost my black purse at the bus stand');
  assert.equal(said.detail, 'I lost my black purse at the bus stand');
  assert.equal(nextField(said), 'name');
});

test('a tapped choice sets the problem', () => {
  const facts = chooseProblem(startFacts('hmm'), 'leak');
  assert.equal(facts.problem, 'water');
  assert.equal(facts.leak, true);
  assert.equal(chooseProblem(facts, 'water').leak, false);
  assert.equal(nextField(chooseProblem(facts, 'other')), 'detail');
});

test('answers that do not fit are refused', () => {
  const facts = startFacts('street light');
  assert.equal(applyAnswer(facts, 'name', '   ').ok, false);
  assert.equal(applyAnswer(facts, 'ward', 'I do not know').ok, false);
  assert.equal(applyAnswer(facts, 'ward', '500').ok, false);
  assert.equal(applyAnswer(facts, 'phone', '12345').ok, false);
  assert.equal(applyAnswer(facts, 'since', 'not sure').ok, false);
});

test('a duration that cannot be read is kept as said on the second try', () => {
  const res = applyAnswer(startFacts('street light'), 'since', 'from the last rain', 1);
  assert.ok(res.ok);
  assert.deepEqual(res.facts.since, { raw: 'from the last rain' });
});

test('clearing a field asks it again', () => {
  const { facts } = converse('The road is damaged', PERSON);
  assert.equal(nextField(clearField(facts, 'phone')), 'phone');
  assert.equal(nextField(clearField(facts, 'problem')), 'problem');
});

test('questions in both languages, worded for the problem', () => {
  for (const field of ['problem', 'detail', ...ASK_ORDER]) {
    const q = question(field, { problem: 'road' });
    assert.ok(q.ml && q.en, field);
  }
  assert.match(question('since', { problem: 'lost' }).en, /When did you lose/);
  assert.match(question('since', { problem: 'road' }).en, /How long/);
  assert.match(question('phone', {}, { retry: true }).en, /10-digit/);
  assert.match(question('name', {}, { retry: true }).en, /Sorry.*name/);
});

test('ack names the problem', () => {
  assert.match(ack({ problem: 'dogs' }).ml, /തെരുവുനായ/);
  assert.match(ack({ problem: 'water', leak: true }).en, /water pipe leaking/);
});

test('summary rows and read-back carry every fact', () => {
  const { facts } = converse('The street light is not working', PERSON);
  const rows = summaryRows(facts, 'ml');
  assert.deepEqual(rows.map((r) => r.field), ['problem', ...ASK_ORDER]);
  assert.equal(rows.find((r) => r.field === 'since').value, '2 ആഴ്ചയായി');
  assert.equal(rows.find((r) => r.field === 'localBody').value, 'കാക്കനാട് ഗ്രാമപഞ്ചായത്ത്');

  const back = readBack(facts);
  for (const part of ['രാജു', 'റോസ് വില്ല', 'വാർഡ് 12', '2 ആഴ്ചയായി', '9 8 4 7 0 1 2 3 4 5', 'ശരിയാണോ']) {
    assert.ok(back.ml.includes(part), part);
  }
  assert.match(back.en, /for 2 weeks/);
});

test('a spoken correction names the field', () => {
  assert.equal(fieldMentioned('പേര് മാറ്റണം'), 'name');
  assert.equal(fieldMentioned('change the phone number'), 'phone');
  assert.equal(fieldMentioned('ward number is wrong'), 'ward');
  assert.equal(fieldMentioned('no'), null);
});

test('the application panel shows what is known and leaves the rest empty', () => {
  const facts = startFacts('വാർഡ് 4-ൽ റോഡ് തകർന്നു');
  const rows = summaryRows(facts, 'en');
  assert.equal(rows.find((r) => r.field === 'problem').value, 'Damaged road');
  assert.equal(rows.find((r) => r.field === 'ward').value, '4');
  assert.equal(rows.find((r) => r.field === 'name').value, null);
  assert.deepEqual(progress(facts), { done: 2, total: 7 });
  assert.deepEqual(progress({}), { done: 0, total: 7 });
});
