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
  lost: [
    'നഷ്ടപ്പെട്ട', 'കാണാതായ', 'കാണാനില്ല', 'കളഞ്ഞുപോയ', 'കളഞ്ഞു പോയ', 'മിസ്സായി', 'മിസ്സ് ആയി', 'ലോസ്റ്റ്',
    'lost', 'missed', 'missing', 'nashtapettu', 'kananilla', 'kanathayi', 'kalanju poyi', 'missayi',
  ],
  found: [
    'കളഞ്ഞുകിട്ടി', 'കളഞ്ഞു കിട്ടി', 'കണ്ടുകിട്ടി', 'വീണുകിട്ടി', 'ഫൗണ്ട്', 'found', 'kalanju kitti', 'kitti',
  ],
};

// Saying you lost something settles it, even when the sentence also names a
// place: "I lost my purse near the street light" is about the purse.
const LOST_FOR_SURE = [
  'നഷ്ടപ്പെട്ടു', 'കാണാതായി', 'കളഞ്ഞുപോയി', 'കളഞ്ഞു പോയി', 'മിസ്സായി', 'ലോസ്റ്റ്',
  'lost', 'missed', 'nashtapettu', 'kalanju poyi', 'missayi',
];

// Words that mark a broken or leaking pipe rather than no supply at all.
const LEAK = ['പൊട്ടി', 'ലീക്ക്', 'ചോർ', 'പാഴാ', 'leak', 'leaking', 'leakage', 'burst', 'bursting', 'potti', 'broken pipe'];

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
  if (LOST_FOR_SURE.some((w) => has(t, w))) return 'lost';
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
const westernDigits = (text) => String(text || '').replace(/[൦-൯]/g, (d) => ML_DIGITS.indexOf(d));

/** The first number in the text, whether said as digits, Malayalam or Manglish. */
export function numberFrom(text) {
  const t = westernDigits(text);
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
  ['corporation', 'കോർപ്പറേഷൻ|കോർപറേഷൻ|corporation'],
  ['municipality', 'മുനിസിപ്പാലിറ്റി|നഗരസഭ|municipality'],
  ['panchayat', 'ഗ്രാമപഞ്ചായത്ത്|പഞ്ചായത്ത്|പഞ്ചായത്തിൽ|പഞ്ചായത്തിലെ|panchayat|panchayath'],
];
// "എന്റെ പഞ്ചായത്ത് കാക്കനാട്" puts a pronoun, not the name, before the word.
const NOT_A_NAME = ['എന്റെ', 'ഞങ്ങളുടെ', 'നമ്മുടെ', 'ente', 'njangalude', 'my', 'our', 'the'];

/** "കാക്കനാട് പഞ്ചായത്ത്" gives {name: "കാക്കനാട്", kind: "panchayat"}. */
export function localBodyFrom(text) {
  // "Grama Panchayat" and "Municipal Corporation" are two words; the name is
  // the word before them, not "Grama".
  const t = String(text || '')
    .replace(/\s+(ഗ്രാമ|grama|gram)\s+(?=(പഞ്ചായ|panchay))/gi, ' ')
    .replace(/\s+(municipal|മുനിസിപ്പൽ)\s+(?=(corporation|കോർപ))/gi, ' ');
  for (const [kind, words] of BODY_WORDS) {
    const before = t.match(new RegExp(`(\\S+)\\s+(${words})`, 'i'));
    if (before && !NOT_A_NAME.includes(before[1].toLowerCase())) return { name: tidyName(before[1]), kind };
    const after = t.match(new RegExp(`(${words})\\s+(\\S+)`, 'i'));
    if (after && tidyName(after[2])) return { name: tidyName(after[2]), kind };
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

const UNITS = [
  ['year', ['വർഷ', 'year', 'varsham', 'varshamayi']],
  ['month', ['മാസ', 'month', 'maasam', 'masam']],
  // "രണ്ടാഴ്ച" writes the ആ of ആഴ്ച as a vowel sign on the number.
  ['week', ['ആഴ്ച', 'ാഴ്ച', 'week', 'aazhcha', 'azhcha']],
  ['day', ['ദിവസ', 'നാളായി', 'day', 'divasam', 'dhivasam', 'naalayi', 'nalayi']],
];
const SEVERAL = ['കുറേ', 'കുറെ', 'കുറച്ച്', 'ഒരുപാട്', 'kure', 'kore', 'kurachu', 'orupaadu', 'orupad', 'many', 'several', 'few', 'some'];
const YESTERDAY = ['ഇന്നലെ', 'yesterday', 'innale'];
const TODAY = ['ഇന്ന്', 'today', 'innu'];

/**
 * How long the problem has gone on: "രണ്ടാഴ്ചയായി", "3 days", "oru maasam".
 * n is null for "several" ("കുറേ ദിവസമായി"), and 0 for today.
 */
export function durationFrom(text) {
  const t = String(text || '').toLowerCase();
  const words = normalise(text);
  let unitOnly = null;
  for (const [unit, unitWords] of UNITS) {
    const word = unitWords.find((w) => t.includes(w));
    if (!word) continue;
    // "രണ്ടാഴ്ച" glues the number to the unit, so look at the few words up to
    // and including the unit word.
    const near = t.slice(0, t.indexOf(word) + word.length).split(/\s+/).slice(-3);
    // Checked first: "ഒരുപാട്" (a lot) starts like "ഒരു" (one).
    if (SEVERAL.some((w) => has(normalise(near.join(' ')), w))) return { n: null, unit };
    // The number closest to the unit: in "വാർഡ് 12-ൽ ... രണ്ടാഴ്ച" the 12 is the ward.
    const n = near.reverse().map(numberFrom).find(Boolean);
    if (n) return { n, unit };
    unitOnly = unitOnly || unit;
  }
  // "today" contains "day", so these come before a bare unit means "one".
  if (YESTERDAY.some((w) => has(words, w))) return { n: 1, unit: 'day' };
  if (TODAY.some((w) => has(words, w))) return { n: 0, unit: 'day' };
  return unitOnly ? { n: 1, unit: unitOnly } : null;
}

const DIGIT_WORDS = {
  zero: 0, oh: 0, poojyam: 0, pujyam: 0, one: 1, onnu: 1, two: 2, randu: 2, three: 3, moonu: 3, munnu: 3,
  four: 4, naalu: 4, nalu: 4, five: 5, anju: 5, six: 6, aaru: 6, seven: 7, ezhu: 7, eight: 8, ettu: 8,
  nine: 9, onpathu: 9, ombathu: 9,
};
const ML_DIGIT_WORDS = [
  ['പൂജ്യ', 0], ['ഒന്ന', 1], ['രണ്ട', 2], ['മൂന്ന', 3], ['നാല', 4], ['അഞ്ച', 5],
  ['ആറ', 6], ['ഏഴ', 7], ['എട്ട', 8], ['ഒമ്പത', 9], ['ഒൻപത', 9],
];
const REPEAT = { double: 2, ഡബിൾ: 2, triple: 3, ട്രിപ്പിൾ: 3 };

/** A ten-digit Indian mobile number, said as digits or digit by digit in words, or null. */
export function phoneFrom(text) {
  let digits = '';
  let repeat = 1;
  for (const word of westernDigits(text).toLowerCase().split(/[\s,.-]+/)) {
    let d = null;
    if (/\d/.test(word)) d = word.replace(/\D/g, '');
    else if (word in DIGIT_WORDS) d = String(DIGIT_WORDS[word]);
    else if (word in REPEAT) {
      repeat = REPEAT[word];
      continue;
    } else {
      const hit = ML_DIGIT_WORDS.find(([stem]) => word.startsWith(stem));
      if (hit) d = String(hit[1]);
    }
    if (d === null) continue;
    digits += d.length === 1 ? d.repeat(repeat) : d;
    repeat = 1;
  }
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
    : digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
  return /^[6-9]\d{9}$/.test(local) ? local : null;
}

const YES = ['ശരി', 'ശരിയാണ്', 'അതെ', 'ഉവ്വ്', 'ഓക്കെ', 'ഓക്കേ', 'കറക്റ്റ്', 'yes', 'ok', 'okay', 'shari', 'sheri', 'seri', 'athe', 'correct', 'confirm'];
const NO = ['വേണ്ട', 'ഇല്ല', 'അല്ല', 'തെറ്റ്', 'മാറ്റണം', 'no', 'cancel', 'venda', 'illa', 'alla', 'wrong', 'skip', 'change', 'mattanam'];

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
    // "രാജു ആണ്" / "Raju aanu": the "is" at the end, never the name "Anu" itself.
    .replace(/\s+(ആണ്|ആകുന്നു|aanu|anu)\s*$/i, '')
    .replace(/[.,!?]+$/, '')
    .trim()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase());
}

/** An address as said, without "എന്റെ വിലാസം" or "my address is" in front. */
export function addressFrom(text) {
  return tidyName(String(text || '')
    .replace(/^(എന്റെ വിലാസം|വിലാസം|എന്റെ അഡ്രസ്|അഡ്രസ്|my address is|address is|address|ente address|ente vilasam)\s*[:,-]?\s*/i, ''));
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
