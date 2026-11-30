import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectProblem, isLeak, numberFrom, wardFrom, localBodyFrom, localBodyAnswer, durationFrom,
  phoneFrom, yesNo, tidyName, addressFrom, understand,
} from '../public/js/understand.js';

test('detects each problem in Malayalam, Manglish and English', () => {
  const cases = [
    ['തെരുവുവിളക്ക് കത്തുന്നില്ല', 'streetlight'],
    ['സ്ട്രീറ്റ് ലൈറ്റ് വർക്ക് ചെയ്യുന്നില്ല', 'streetlight'],
    ['The street light is not working', 'streetlight'],
    ['street light kathunnilla', 'streetlight'],
    ['വെള്ളം പൈപ്പ് പൊട്ടി ലീക്ക് ആകുന്നു', 'water'],
    ['A water pipe is leaking', 'water'],
    ['kudivellam kittunnilla', 'water'],
    ['മാലിന്യം എടുക്കുന്നില്ല', 'waste'],
    ['Waste is not collected', 'waste'],
    ['റോഡ് മുഴുവൻ കുഴിയാണ്', 'road'],
    ['The road is damaged', 'road'],
    ['theruvu naaya shalyam undu', 'dogs'],
    ['There are issues with stray dogs', 'dogs'],
    ['I found something', 'found'],
    ['എനിക്ക് ഒരു പേഴ്സ് കളഞ്ഞുകിട്ടി', 'found'],
    ['I missed something', 'lost'],
    ['എന്റെ പേഴ്സ് നഷ്ടപ്പെട്ടു', 'lost'],
    ['ente phone kalanju poyi', 'lost'],
  ];
  for (const [text, kind] of cases) assert.equal(detectProblem(text), kind, text);
});

test('losing something beats the place it was lost', () => {
  assert.equal(detectProblem('I lost my purse near the street light'), 'lost');
  assert.equal(detectProblem('റോഡിൽ വെച്ച് എന്റെ ഫോൺ നഷ്ടപ്പെട്ടു'), 'lost');
});

test('nothing clear gives null', () => {
  assert.equal(detectProblem('hello'), null);
  assert.equal(detectProblem(''), null);
  assert.equal(detectProblem('lightning'), null);
});

test('leak or no supply', () => {
  assert.equal(isLeak('pipe potti vellam pokunnu'), true);
  assert.equal(isLeak('A water pipe is leaking'), true);
  assert.equal(isLeak('വെള്ളം കിട്ടുന്നില്ല'), false);
});

test('numbers as digits, Malayalam digits, Malayalam and Manglish words', () => {
  assert.equal(numberFrom('12'), 12);
  assert.equal(numberFrom('൧൨'), 12);
  assert.equal(numberFrom('പന്ത്രണ്ട്'), 12);
  assert.equal(numberFrom('പതിനൊന്ന്'), 11);
  assert.equal(numberFrom('anju'), 5);
  assert.equal(numberFrom('twelve'), 12);
  assert.equal(numberFrom('nothing'), null);
});

test('ward numbers before or after the word', () => {
  assert.equal(wardFrom('വാർഡ് 12'), 12);
  assert.equal(wardFrom('ward twelve'), 12);
  assert.equal(wardFrom('പന്ത്രണ്ടാം വാർഡ്'), 12);
  assert.equal(wardFrom('12'), null);
});

test('local bodies, including two-word names', () => {
  assert.deepEqual(localBodyFrom('കാക്കനാട് പഞ്ചായത്ത്'), { name: 'കാക്കനാട്', kind: 'panchayat' });
  assert.deepEqual(localBodyFrom('Kumbalangi Grama Panchayat'), { name: 'Kumbalangi', kind: 'panchayat' });
  assert.deepEqual(localBodyFrom('കുമ്പളങ്ങി ഗ്രാമ പഞ്ചായത്ത്'), { name: 'കുമ്പളങ്ങി', kind: 'panchayat' });
  assert.deepEqual(localBodyFrom('Kochi Municipal Corporation'), { name: 'Kochi', kind: 'corporation' });
  assert.deepEqual(localBodyFrom('ആലുവ നഗരസഭ'), { name: 'ആലുവ', kind: 'municipality' });
  assert.deepEqual(localBodyFrom('ente panchayat kakkanad aanu'), { name: 'Kakkanad', kind: 'panchayat' });
  assert.equal(localBodyFrom('Kakkanad'), null);
});

test('a bare name answers "which panchayat?"', () => {
  assert.deepEqual(localBodyAnswer('kakkanad'), { name: 'Kakkanad', kind: 'panchayat' });
  assert.deepEqual(localBodyAnswer('Thrissur corporation'), { name: 'Thrissur', kind: 'corporation' });
  assert.equal(localBodyAnswer('  '), null);
});

test('durations', () => {
  assert.deepEqual(durationFrom('രണ്ടാഴ്ചയായി'), { n: 2, unit: 'week' });
  assert.deepEqual(durationFrom('3 days'), { n: 3, unit: 'day' });
  assert.deepEqual(durationFrom('oru maasam'), { n: 1, unit: 'month' });
  assert.deepEqual(durationFrom('മാസമായി'), { n: 1, unit: 'month' });
  assert.deepEqual(durationFrom('രണ്ട് വർഷമായി'), { n: 2, unit: 'year' });
  assert.deepEqual(durationFrom('കുറേ ദിവസമായി'), { n: null, unit: 'day' });
  assert.deepEqual(durationFrom('ഒരുപാട് ദിവസമായി'), { n: null, unit: 'day' });
  assert.deepEqual(durationFrom('for several weeks'), { n: null, unit: 'week' });
  assert.deepEqual(durationFrom('ഇന്നലെ മുതൽ'), { n: 1, unit: 'day' });
  assert.deepEqual(durationFrom('yesterday'), { n: 1, unit: 'day' });
  assert.deepEqual(durationFrom('today'), { n: 0, unit: 'day' });
  assert.equal(durationFrom('the light is not working now'), null);
  assert.equal(durationFrom('I do not know'), null);
});

test('"some dogs ... for two weeks" is two weeks, not several', () => {
  assert.deepEqual(durationFrom('some dogs have been here for two weeks'), { n: 2, unit: 'week' });
});

test('phone numbers as digits, with country code, or word by word', () => {
  assert.equal(phoneFrom('9847012345'), '9847012345');
  assert.equal(phoneFrom('98470 12345'), '9847012345');
  assert.equal(phoneFrom('+91 98470-12345'), '9847012345');
  assert.equal(phoneFrom('09847012345'), '9847012345');
  assert.equal(phoneFrom('൯൮൪൭൦൧൨൩൪൫'), '9847012345');
  assert.equal(phoneFrom('nine eight four seven zero one two three four five'), '9847012345');
  assert.equal(phoneFrom('nine double eight four seven zero one two three four'), '9884701234');
  assert.equal(phoneFrom('ഒമ്പത് എട്ട് നാല് ഏഴ് പൂജ്യം ഒന്ന് രണ്ട് മൂന്ന് നാല് അഞ്ച്'), '9847012345');
  assert.equal(phoneFrom('12345'), null);
  assert.equal(phoneFrom('1234567890'), null);
});

test('yes and no as whole words only', () => {
  assert.equal(yesNo('ശരി'), 'yes');
  assert.equal(yesNo('Yes, correct.'), 'yes');
  assert.equal(yesNo('athe'), 'yes');
  assert.equal(yesNo('മാറ്റണം'), 'no');
  assert.equal(yesNo('no'), 'no');
  assert.equal(yesNo('change'), 'no');
  assert.equal(yesNo('കത്തുന്നില്ല'), null);
});

test('names and addresses without filler', () => {
  assert.equal(tidyName('എന്റെ പേര് രാജു ആണ്'), 'രാജു');
  assert.equal(tidyName('my name is anu thomas'), 'Anu Thomas');
  assert.equal(addressFrom('എന്റെ വിലാസം റോസ് വില്ല, കാക്കനാട്'), 'റോസ് വില്ല, കാക്കനാട്');
  assert.equal(addressFrom('my address is rose villa, kakkanad'), 'Rose Villa, Kakkanad');
});

test('understand pulls every fact out of one sentence', () => {
  assert.deepEqual(
    understand('കാക്കനാട് പഞ്ചായത്ത് വാർഡ് 12-ൽ തെരുവുവിളക്ക് രണ്ടാഴ്ചയായി കത്തുന്നില്ല'),
    { problem: 'streetlight', ward: 12, localBody: { name: 'കാക്കനാട്', kind: 'panchayat' }, since: { n: 2, unit: 'week' } },
  );
  assert.deepEqual(understand('A water pipe is leaking'), { problem: 'water', leak: true });
});

test('the name "Anu" is a name, not the Manglish "is"', () => {
  assert.equal(tidyName('Anu'), 'Anu');
  assert.equal(tidyName('Raju anu'), 'Raju');
  assert.equal(tidyName('രാജു ആണ്'), 'രാജു');
});

test('one week glued to its number', () => {
  assert.deepEqual(durationFrom('ഒരാഴ്ചയായി'), { n: 1, unit: 'week' });
});
