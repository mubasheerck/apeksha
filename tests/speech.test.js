import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transcriptOf, msLeft, TIMING } from '../public/js/speech.js';

const results = (...texts) => texts.map((t) => [{ transcript: t }]);

test('results add up into one answer', () => {
  assert.equal(transcriptOf(results('Rose Villa', ' Palachuvadu')), 'Rose Villa Palachuvadu');
});

test("Android's repeated results are not doubled", () => {
  assert.equal(transcriptOf(results('Rose', 'Rose Villa', 'Rose Villa Palachuvadu')), 'Rose Villa Palachuvadu');
});

test('waits long for the first word, then stops after a short pause', () => {
  const startedAt = 0;
  assert.equal(msLeft({ startedAt, lastHeardAt: 0, now: 5000 }), TIMING.waitForSpeech - 5000);
  assert.ok(TIMING.waitForSpeech >= 10000, 'people get at least ten seconds to start');
  assert.equal(msLeft({ startedAt, lastHeardAt: 6000, now: 7000 }), TIMING.pauseAfterSpeech - 1000);
  assert.ok(msLeft({ startedAt, lastHeardAt: 6000, now: 6000 + TIMING.pauseAfterSpeech }) <= 0);
});

test('never listens past the longest answer', () => {
  const now = TIMING.longest;
  assert.ok(msLeft({ startedAt: 0, lastHeardAt: now - 100, now }) <= 0);
});
