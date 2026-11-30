// Turning what someone said into the facts an application needs.
//
// Chrome's Malayalam recogniser (ml-IN) writes English words in Malayalam
// script ("സ്ട്രീറ്റ് ലൈറ്റ്", "വാർഡ്"), and people mix Malayalam, Manglish and
// English in one sentence. So every list here carries all three spellings,
// and nothing assumes the sentence is in one language.
//
// Pure functions only: the browser and the tests import the same file.

export const PROBLEMS = {
  streetlight: [
    'തെരുവുവിളക്ക്', 'തെരുവ് വിളക്ക്', 'വഴിവിളക്ക്', 'സ്ട്രീറ്റ് ലൈറ്റ്', 'സ്ട്രീറ്റ്ലൈറ്റ്', 'ലൈറ്റ്',
    'വിളക്ക്', 'ബൾബ്', 'street light', 'streetlight', 'light', 'vilakku', 'bulb',
  ],
  water: [
    'കുടിവെള്ളം', 'വെള്ളം', 'പൈപ്പ്', 'വാട്ടർ', 'ടാപ്പ്', 'water', 'pipe', 'vellam', 'kudivellam', 'tap',
  ],
  waste: [
    'മാലിന്യം', 'മാലിന്യ', 'വേസ്റ്റ്', 'ചവറ്', 'ചപ്പുചവറ്', 'പ്ലാസ്റ്റിക്', 'ഹരിതകർമ്മ', 'ഗാർബേജ്',
    'waste', 'garbage', 'plastic', 'maalinyam', 'malinyam', 'chavar', 'haritha karma',
  ],
  road: [
    'റോഡ്', 'റോഡിൽ', 'കുഴി', 'ടാറിങ്', 'road', 'pothole', 'potholes', 'kuzhi', 'tarring',
  ],
  dogs: [
    'തെരുവുനായ', 'തെരുവ് നായ', 'നായ', 'പട്ടി', 'ഡോഗ്', 'dog', 'dogs', 'stray', 'patti', 'naaya', 'naya',
  ],
};

// Words that mark a broken or leaking pipe rather than no supply at all.
const LEAK = ['പൊട്ടി', 'ലീക്ക്', 'ചോർ', 'പാഴാ', 'leak', 'burst', 'potti', 'broken pipe'];

const normalise = (text) => ` ${String(text || '').toLowerCase().replace(/[.,!?।]/g, ' ').replace(/\s+/g, ' ').trim()} `;

const has = (text, word) => {
  // Latin words must stand alone ("light" must not match "lightning"); Malayalam
  // words carry case endings ("റോഡിൽ", "പൈപ്പിന്റെ"), so they match as prefixes.
  if (/^[a-z ]+$/.test(word)) return text.includes(` ${word} `) || text.includes(` ${word}s `);
  return text.includes(word);
};

/** Which kind of complaint this is, or null when nothing matched clearly. */
export function detectProblem(text) {
  const t = normalise(text);
  let best = null;
  let bestScore = 0;
  for (const [kind, words] of Object.entries(PROBLEMS)) {
    // Longer, more specific words count for more: "വഴിവിളക്ക്" beats a bare "ലൈറ്റ്".
    const score = words.filter((w) => has(t, w)).reduce((sum, w) => sum + w.length, 0);
    if (score > bestScore) {
      best = kind;
      bestScore = score;
    }
  }
  return best;
}

export const isLeak = (text) => LEAK.some((w) => has(normalise(text), w));

// Number words, longest first so "പതിനൊന്ന്" is never read as "പത്ത്" + something.
const ML_NUMBERS = [
  ['പത്തൊമ്പത', 19], ['പത്തൊൻപത', 19], ['പതിനെട്ട', 18], ['പതിനേഴ', 17], ['പതിനാറ', 16],
  ['പതിനഞ്ച', 15], ['പതിനാല', 14], ['പതിമൂന്ന', 13], ['പന്ത്രണ്ട', 12], ['പതിനൊന്ന', 11],
  ['ഇരുപത', 20], ['പത്ത', 10], ['ഒമ്പത', 9], ['ഒൻപത', 9], ['എട്ട', 8], ['ഏഴ', 7], ['ആറ', 6],
  ['അഞ്ച', 5], ['നാല', 4], ['മൂന്ന', 3], ['രണ്ട', 2], ['ഒന്ന', 1], ['ഒരു', 1], ['ഒരാ', 1],
];
const LATIN_NUMBERS = {
  one: 1, onnu: 1, oru: 1, two: 2, randu: 2, three: 3, moonu: 3, munnu: 3, four: 4, naalu: 4, nalu: 4,
  five: 5, anju: 5, six: 6, aaru: 6, seven: 7, ezhu: 7, eight: 8, ettu: 8, nine: 9, onpathu: 9,
  ten: 10, pathu: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};
const ML_DIGITS = '൦൧൨൩൪൫൬൭൮൯';

/** The first number in the text, whether said as digits, Malayalam or Manglish. */
export function numberFrom(text) {
  const t = String(text || '').replace(/[൦-൯]/g, (d) => ML_DIGITS.indexOf(d));
  const digits = t.match(/\d+/);
  if (digits) return Number(digits[0]);
  for (const word of t.toLowerCase().split(/[\s,.-]+/)) {
    if (LATIN_NUMBERS[word]) return LATIN_NUMBERS[word];
    const hit = ML_NUMBERS.find(([stem]) => word.startsWith(stem));
    if (hit) return hit[1];
  }
  return null;
}

/** "വാർഡ് 12", "ward twelve", "പന്ത്രണ്ടാം വാർഡ്" all give 12. */
export function wardFrom(text) {
  const words = String(text || '').toLowerCase().split(/\s+/);
  const at = words.findIndex((w) => w.startsWith('വാർഡ') || w.startsWith('ward'));
  if (at === -1) return null;
  // The number comes after "ward" in English and usually before it in Malayalam.
  const after = numberFrom(words.slice(at + 1, at + 3).join(' '));
  if (after) return after;
  return numberFrom(words.slice(Math.max(0, at - 2), at).join(' '));
}

const BODY_WORDS = [
  ['corporation', /(\S+)\s+(കോർപ്പറേഷൻ|കോർപറേഷൻ|corporation)/i],
  ['municipality', /(\S+)\s+(മുനിസിപ്പാലിറ്റി|നഗരസഭ|municipality)/i],
  ['panchayat', /(\S+)\s+(ഗ്രാമപഞ്ചായത്ത്|പഞ്ചായത്ത്|പഞ്ചായത്തിൽ|പഞ്ചായത്തിലെ|panchayat|panchayath)/i],
];

/** "കാക്കനാട് പഞ്ചായത്ത്" gives {name: "കാക്കനാട്", kind: "panchayat"}. */
export function localBodyFrom(text) {
  const t = String(text || '');
  for (const [kind, pattern] of BODY_WORDS) {
    const m = t.match(pattern);
    if (m) return { name: tidyName(m[1]), kind };
  }
  return null;
}

/** An answer to "which panchayat?", which may be just the name. */
export function localBodyAnswer(text) {
  const found = localBodyFrom(text);
  if (found) return found;
  const name = tidyName(text);
  return name ? { name, kind: 'panchayat' } : null;
}

/** How long the problem has gone on: "രണ്ടാഴ്ചയായി", "3 days", "oru maasam". */
export function durationFrom(text) {
  const t = String(text || '').toLowerCase();
  const units = [
    ['month', ['മാസ', 'month', 'maasam', 'masam']],
    ['week', ['ആഴ്ച', 'week', 'aazhcha', 'azhcha']],
    ['day', ['ദിവസ', 'day', 'divasam', 'dhivasam']],
  ];
  for (const [unit, words] of units) {
    const word = words.find((w) => t.includes(w));
    if (!word) continue;
    // "രണ്ടാഴ്ച" glues the number to the unit, so look at the text up to and
    // including the unit word.
    const upTo = t.slice(0, t.indexOf(word) + word.length);
    const n = numberFrom(upTo.split(/\s+/).slice(-3).join(' ')) || 1;
    return { n, unit };
  }
  return null;
}

/** A ten-digit Indian mobile number, or null. */
export function phoneFrom(text) {
  const digits = String(text || '').replace(/[൦-൯]/g, (d) => ML_DIGITS.indexOf(d)).replace(/\D/g, '');
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(local) ? local : null;
}

const YES = ['ശരി', 'ശരിയാണ്', 'അതെ', 'ഉവ്വ്', 'ഓക്കെ', 'ഓക്കേ', 'കറക്റ്റ്', 'yes', 'ok', 'okay', 'shari', 'sheri', 'seri', 'athe', 'correct', 'confirm'];
const NO = ['വേണ്ട', 'ഇല്ല', 'അല്ല', 'തെറ്റ്', 'മാറ്റണം', 'no', 'cancel', 'venda', 'illa', 'alla', 'wrong', 'skip'];

const wholeWords = (text) => normalise(text).trim().split(' ');

/** 'yes', 'no' or null: only whole words count, so "കത്തുന്നില്ല" is not a no. */
export function yesNo(text) {
  const words = wholeWords(text);
  if (words.some((w) => NO.includes(w))) return 'no';
  if (words.some((w) => YES.includes(w))) return 'yes';
  return null;
}

/** Names and places as people said them, without filler like "എന്റെ പേര്". */
export function tidyName(text) {
  return String(text || '')
    .replace(/^(എന്റെ പേര്|എന്റെ പേര്|പേര്|my name is|name is|i am|ente peru|ente per)\s*/i, '')
    .replace(/\s*(ആണ്|ആകുന്നു|aanu|anu)\s*$/i, '')
    .replace(/[.,!?]+$/, '')
    .trim()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase());
}

/** Everything the first sentence already tells us, so we don't ask it again. */
export function understand(text) {
  const facts = {};
  const problem = detectProblem(text);
  if (problem) facts.problem = problem;
  if (problem === 'water') facts.leak = isLeak(text);
  const ward = wardFrom(text);
  if (ward) facts.ward = ward;
  const body = localBodyFrom(text);
  if (body) facts.localBody = body;
  const since = durationFrom(text);
  if (since) facts.since = since;
  return facts;
}
