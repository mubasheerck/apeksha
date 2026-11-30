// How facts are written out, in Malayalam ('ml') or English ('en').
// The read-back and the letter both use these, so they always agree.

const PROBLEM_LABELS = {
  streetlight: ['തെരുവുവിളക്ക് കത്തുന്നില്ല', 'Street light not working'],
  leak: ['കുടിവെള്ള പൈപ്പ് പൊട്ടി ചോരുന്നു', 'Water pipe leaking'],
  water: ['കുടിവെള്ളം കിട്ടുന്നില്ല', 'No drinking water'],
  waste: ['മാലിന്യം ശേഖരിക്കുന്നില്ല', 'Waste not collected'],
  road: ['റോഡ് തകർന്നു', 'Damaged road'],
  dogs: ['തെരുവുനായ ശല്യം', 'Stray dogs'],
  lost: ['സാധനം നഷ്ടപ്പെട്ടു', 'Lost something'],
  found: ['സാധനം കളഞ്ഞുകിട്ടി', 'Found something'],
  other: ['മറ്റൊരു പ്രശ്നം', 'Another problem'],
};

const pick = ([ml, en], lang) => (lang === 'en' ? en : ml);

/** The problem choices people can tap, in the order they're shown. */
export const PROBLEM_CHOICES = Object.keys(PROBLEM_LABELS);

/** A water problem is one of two choices, depending on whether the pipe leaks. */
export const choiceOf = (facts) => (facts.problem === 'water' && facts.leak ? 'leak' : facts.problem);

export const choiceLabel = (choice, lang) => pick(PROBLEM_LABELS[choice] || PROBLEM_LABELS.other, lang);

export const problemLabel = (facts, lang) => choiceLabel(choiceOf(facts), lang);

const BODY_KINDS = {
  panchayat: ['ഗ്രാമപഞ്ചായത്ത്', 'Grama Panchayat'],
  municipality: ['മുനിസിപ്പാലിറ്റി', 'Municipality'],
  corporation: ['കോർപ്പറേഷൻ', 'Corporation'],
};

/** "കാക്കനാട് ഗ്രാമപഞ്ചായത്ത്" or "Kakkanad Grama Panchayat". */
export function localBodyName(body, lang) {
  if (!body) return '';
  return `${body.name} ${pick(BODY_KINDS[body.kind] || BODY_KINDS.panchayat, lang)}`;
}

/** Who represents a ward: a member in a panchayat, a councillor in a town. */
export function wardRep(body, lang) {
  return body && body.kind !== 'panchayat'
    ? pick(['വാർഡ് കൗൺസിലർ', 'Ward Councillor'], lang)
    : pick(['വാർഡ് മെമ്പർ', 'Ward Member'], lang);
}

// [singular, "for n of them" (ongoing), plural "for several" (ongoing), plural "ago"]
const ML_UNITS = {
  day: ['ദിവസം', 'ദിവസമായി', 'ദിവസങ്ങളായി', 'ദിവസങ്ങൾക്ക് മുമ്പ്'],
  week: ['ആഴ്ച', 'ആഴ്ചയായി', 'ആഴ്ചകളായി', 'ആഴ്ചകൾക്ക് മുമ്പ്'],
  month: ['മാസം', 'മാസമായി', 'മാസങ്ങളായി', 'മാസങ്ങൾക്ക് മുമ്പ്'],
  year: ['വർഷം', 'വർഷമായി', 'വർഷങ്ങളായി', 'വർഷങ്ങൾക്ക് മുമ്പ്'],
};

/** Lost and found are events ("2 days ago"); the rest go on ("for 2 days"). */
export const isEvent = (problem) => problem === 'lost' || problem === 'found';

/**
 * The duration as it sits in a sentence: "2 ആഴ്ചയായി" / "for 2 weeks" for a
 * problem, "2 ദിവസം മുമ്പ്" / "2 days ago" for something lost or found.
 */
export function sinceText(since, problem, lang) {
  if (!since) return '';
  if (since.raw) return `(${since.raw})`;
  const { n, unit } = since;
  const ml = ML_UNITS[unit] || ML_UNITS.day;
  const en = (count) => `${count} ${unit}${count === 1 ? '' : 's'}`;
  if (isEvent(problem)) {
    if (n === 0) return pick(['ഇന്ന്', 'today'], lang);
    if (n === 1 && unit === 'day') return pick(['ഇന്നലെ', 'yesterday'], lang);
    if (n === null) return pick([`കുറേ ${ml[3]}`, `several ${unit}s ago`], lang);
    return pick([`${n} ${ml[0]} മുമ്പ്`, `${en(n)} ago`], lang);
  }
  if (n === 0) return pick(['ഇന്ന് മുതൽ', 'since today'], lang);
  if (n === null) return pick([`കുറേ ${ml[2]}`, `for several ${unit}s`], lang);
  return pick([`${n} ${ml[1]}`, `for ${en(n)}`], lang);
}

/** "9 8 4 7 0 1 2 3 4 5", so a voice reads a phone number digit by digit. */
export const spacedDigits = (text) => String(text || '').split('').join(' ');

/** "30/11/2026" */
export function formatDate(date) {
  const two = (n) => String(n).padStart(2, '0'); // taste-skill-ignore: a date, not numbering
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}`;
}
