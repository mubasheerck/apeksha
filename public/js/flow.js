// The conversation: what to ask next, what an answer means, and how to read
// everything back. Pure functions over a plain `facts` object, so the page and
// the tests drive exactly the same logic.
//
// facts = {
//   said, problem, leak, detail, name, address, ward,
//   localBody: { name, kind }, since: { n, unit } | { raw }, phone,
// }

import {
  understand, detectProblem, isLeak, wardFrom, numberFrom, localBodyFrom, localBodyAnswer,
  durationFrom, phoneFrom, tidyName, addressFrom,
} from './understand.js';
import { problemLabel, choiceLabel, localBodyName, sinceText, spacedDigits, isEvent } from './format.js';

/** The details every letter needs, asked in this order. */
export const ASK_ORDER = ['name', 'address', 'ward', 'localBody', 'since', 'phone'];

// For these the letter quotes what the person said, so it has to be said.
const NEEDS_DETAIL = ['lost', 'found', 'other'];

// "I lost my phone at the bus stand" already says what and where;
// "I found something" doesn't.
function detailFromSentence(facts, text) {
  if (!isEvent(facts.problem) || facts.detail) return facts;
  return String(text || '').trim().split(/\s+/).length >= 4 ? { ...facts, detail: text.trim() } : facts;
}

/** Facts from the first thing the person said. */
export function startFacts(said) {
  const text = String(said || '').trim();
  return detailFromSentence({ said: text, ...understand(text) }, text);
}

/** The next thing to ask about, or null when the letter can be written. */
export function nextField(facts) {
  if (!facts.problem) return 'problem';
  if (NEEDS_DETAIL.includes(facts.problem) && !facts.detail) return 'detail';
  return ASK_ORDER.find((field) => facts[field] == null) || null;
}

/** Set the problem from a tapped choice ('leak' and 'water' are both water). */
export function chooseProblem(facts, choice) {
  const next = { ...facts };
  delete next.detail;
  delete next.leak;
  next.problem = choice === 'leak' ? 'water' : choice;
  if (next.problem === 'water') next.leak = choice === 'leak';
  return detailFromSentence(next, facts.said);
}

/** Forget one answer so it is asked again. */
export function clearField(facts, field) {
  const next = { ...facts };
  delete next[field];
  if (field === 'problem') {
    delete next.leak;
    delete next.detail;
  }
  return next;
}

/**
 * Apply an answer to the question about `field`. `attempt` counts earlier
 * failed answers to the same question; a second try at the problem or the
 * duration is taken as said rather than asked a third time.
 * Returns { ok, facts }.
 */
export function applyAnswer(facts, field, text, attempt = 0) {
  const said = String(text || '').trim();
  const fail = { ok: false, facts };
  if (!said) return fail;
  let next = { ...facts };

  switch (field) {
    case 'problem': {
      const problem = detectProblem(said);
      if (problem) {
        // The answer may carry a ward or a duration too.
        next = { ...understand(said), ...stripEmpty(facts), problem };
        delete next.detail;
        if (problem === 'water') next.leak = isLeak(said);
        else delete next.leak;
        next = detailFromSentence(next, said);
      } else if (attempt >= 1) {
        next.problem = 'other';
        next.detail = said;
      } else return fail;
      break;
    }
    case 'detail':
      next.detail = said;
      break;
    case 'name': {
      const name = tidyName(said);
      if (!name) return fail;
      next.name = name;
      break;
    }
    case 'address': {
      const address = addressFrom(said);
      if (!address) return fail;
      next.address = address;
      break;
    }
    case 'ward': {
      const ward = wardFrom(said) ?? numberFrom(said);
      if (!ward || ward < 1 || ward > 200) return fail;
      next.ward = ward;
      break;
    }
    case 'localBody': {
      const body = localBodyAnswer(said);
      if (!body) return fail;
      next.localBody = body;
      break;
    }
    case 'since': {
      const since = durationFrom(said);
      if (since) next.since = since;
      else if (attempt >= 1) next.since = { raw: said };
      else return fail;
      break;
    }
    case 'phone': {
      const phone = phoneFrom(said);
      if (!phone) return fail;
      next.phone = phone;
      break;
    }
    default:
      return fail;
  }

  // Answers often carry more than was asked: "Kakkanad panchayat, ward 5".
  if (field !== 'name' && field !== 'phone') {
    if (next.ward == null) {
      const ward = wardFrom(said);
      if (ward) next.ward = ward;
    }
    if (next.localBody == null) {
      const body = localBodyFrom(said);
      if (body) next.localBody = body;
    }
  }
  return { ok: true, facts: next };
}

const stripEmpty = (facts) => Object.fromEntries(Object.entries(facts).filter(([, v]) => v != null));

const QUESTIONS = {
  problem: {
    ml: 'എന്താണ് പ്രശ്നം? താഴെ നിന്ന് തിരഞ്ഞെടുക്കാം, അല്ലെങ്കിൽ പറയാം.',
    en: 'What is the problem? Pick one below, or say it.',
  },
  detail: {
    lost: {
      ml: 'എന്താണ് നഷ്ടപ്പെട്ടത്, എവിടെ വെച്ച്? നിറമോ അടയാളമോ ഉണ്ടെങ്കിൽ അതും പറയൂ.',
      en: 'What did you lose, and where? Mention its colour or any marks.',
    },
    found: {
      ml: 'എന്താണ് കിട്ടിയത്, എവിടെ നിന്ന്?',
      en: 'What did you find, and where?',
    },
    other: {
      ml: 'പ്രശ്നം എന്താണെന്ന് ഒന്ന് വിശദമായി പറയാമോ?',
      en: 'Could you describe the problem?',
    },
  },
  name: { ml: 'നിങ്ങളുടെ പേര് എന്താണ്?', en: 'What is your name?' },
  address: {
    ml: 'നിങ്ങളുടെ വിലാസം പറയൂ. വീട്ടുപേരും സ്ഥലവും.',
    en: 'What is your address? Your house name and place.',
  },
  ward: { ml: 'ഏത് വാർഡ് ആണ്? വാർഡ് നമ്പർ പറയൂ.', en: 'What is your ward number?' },
  localBody: {
    ml: 'ഏത് പഞ്ചായത്ത് ആണ്? മുനിസിപ്പാലിറ്റിയോ കോർപ്പറേഷനോ ആണെങ്കിൽ അതും പറയാം.',
    en: 'Which panchayat? If it is a municipality or corporation, say that.',
  },
  since: {
    problem: { ml: 'ഈ പ്രശ്നം തുടങ്ങിയിട്ട് എത്ര നാളായി?', en: 'How long has this problem been there?' },
    lost: { ml: 'എപ്പോഴാണ് നഷ്ടപ്പെട്ടത്?', en: 'When did you lose it?' },
    found: { ml: 'എപ്പോഴാണ് കിട്ടിയത്?', en: 'When did you find it?' },
  },
  phone: { ml: 'നിങ്ങളുടെ ഫോൺ നമ്പർ പറയൂ.', en: 'What is your phone number?' },
};

const RETRY = {
  problem: {
    ml: 'ക്ഷമിക്കണം, പ്രശ്നം മനസ്സിലായില്ല.',
    en: "Sorry, I couldn't tell which problem that is.",
  },
  ward: {
    ml: 'വാർഡ് നമ്പർ മനസ്സിലായില്ല. നമ്പർ മാത്രം പറയൂ, ഉദാഹരണത്തിന് പന്ത്രണ്ട്.',
    en: "I didn't catch the ward number. Just say the number, like twelve.",
  },
  since: {
    ml: 'എത്ര ദിവസം, ആഴ്ച, അല്ലെങ്കിൽ മാസം? ഉദാഹരണത്തിന് രണ്ടാഴ്ച.',
    en: 'How many days, weeks or months? For example, two weeks.',
  },
  phone: {
    ml: 'ഫോൺ നമ്പർ ശരിയായില്ല. പത്ത് അക്കങ്ങളും പറയൂ, അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ.',
    en: "That isn't a 10-digit mobile number. Say all ten digits, or type it.",
  },
  any: {
    ml: 'ക്ഷമിക്കണം, കേട്ടില്ല. ഒന്നുകൂടി പറയാമോ?',
    en: "Sorry, I didn't catch that. Could you say it again?",
  },
};

/** The question for `field` as { ml, en }; `retry` after an answer didn't fit. */
export function question(field, facts, { retry = false } = {}) {
  let q = QUESTIONS[field];
  if (field === 'detail') q = q[facts.problem] || q.other;
  if (field === 'since') q = q[facts.problem] || q.problem;
  if (!retry) return q;
  // The specific retries already say what to answer; the general one is an
  // apology in front of the question.
  if (field === 'problem') return join(RETRY.problem, q);
  if (RETRY[field]) return RETRY[field];
  return join(RETRY.any, q);
}

/** Two messages spoken one after the other. */
export function join(...messages) {
  const parts = messages.filter(Boolean);
  return { ml: parts.map((m) => m.ml).join(' '), en: parts.map((m) => m.en).join(' ') };
}

/** Said once the problem is known, before the first question. */
export function ack(facts) {
  return {
    ml: `ശരി: ${problemLabel(facts, 'ml')}. കത്ത് എഴുതാൻ കുറച്ച് വിവരങ്ങൾ കൂടി വേണം.`,
    en: `Got it: ${problemLabel(facts, 'en').toLowerCase()}. I need a few details for the letter.`,
  };
}

const LABELS = {
  problem: ['പ്രശ്നം', 'Problem'],
  detail: ['വിവരം', 'Details'],
  name: ['പേര്', 'Name'],
  address: ['വിലാസം', 'Address'],
  ward: ['വാർഡ്', 'Ward'],
  localBody: ['പഞ്ചായത്ത്', 'Panchayat'],
  since: ['എത്ര നാളായി', 'How long'],
  sinceEvent: ['എപ്പോൾ', 'When'],
  phone: ['ഫോൺ', 'Phone'],
};

/**
 * One row per fact, for the application panel and the confirmation screen:
 * { field, label, value }. A fact not given yet has value null.
 */
export function summaryRows(facts, lang) {
  const i = lang === 'en' ? 1 : 0;
  const has = (v) => v !== undefined && v !== null && v !== '';
  const rows = [{ field: 'problem', label: LABELS.problem[i], value: facts.problem ? problemLabel(facts, lang) : null }];
  if (NEEDS_DETAIL.includes(facts.problem)) rows.push({ field: 'detail', label: LABELS.detail[i], value: facts.detail || null });
  rows.push(
    { field: 'name', label: LABELS.name[i], value: facts.name || null },
    { field: 'address', label: LABELS.address[i], value: facts.address || null },
    { field: 'ward', label: LABELS.ward[i], value: has(facts.ward) ? String(facts.ward) : null },
    { field: 'localBody', label: LABELS.localBody[i], value: facts.localBody ? localBodyName(facts.localBody, lang) : null },
    {
      field: 'since',
      label: (isEvent(facts.problem) ? LABELS.sinceEvent : LABELS.since)[i],
      value: facts.since ? sinceText(facts.since, facts.problem, lang) : null,
    },
    { field: 'phone', label: LABELS.phone[i], value: facts.phone || null },
  );
  return rows;
}

/** How many of the letter's details are known: { done, total }. */
export function progress(facts) {
  const rows = summaryRows(facts || {}, 'en');
  return { done: rows.filter((r) => r.value !== null).length, total: rows.length };
}

/** Everything read back aloud, ending with the request to confirm. */
export function readBack(facts) {
  const say = (lang) => {
    const ml = lang === 'ml';
    const parts = [
      ml ? 'ഞാൻ എഴുതിയത് ഇങ്ങനെയാണ്.' : "Here's what I have.",
      `${problemLabel(facts, lang)}.`,
      facts.detail && NEEDS_DETAIL.includes(facts.problem) ? `${facts.detail}.` : '',
      ml ? `പേര്: ${facts.name}.` : `Name: ${facts.name}.`,
      ml ? `വിലാസം: ${facts.address}.` : `Address: ${facts.address}.`,
      ml ? `വാർഡ് ${facts.ward}, ${localBodyName(facts.localBody, lang)}.` : `Ward ${facts.ward}, ${localBodyName(facts.localBody, lang)}.`,
      `${sinceText(facts.since, facts.problem, lang)}.`,
      ml ? `ഫോൺ: ${spacedDigits(facts.phone)}.` : `Phone: ${spacedDigits(facts.phone)}.`,
      ml ? 'ഇത് ശരിയാണോ? ശരി എന്നോ മാറ്റണം എന്നോ പറയൂ.' : 'Is this right? Say yes, or say change.',
    ];
    return parts.filter(Boolean).join(' ');
  };
  return { ml: say('ml'), en: say('en') };
}

const FIELD_WORDS = [
  ['ward', ['വാർഡ്', 'ward']],
  ['localBody', ['പഞ്ചായത്ത്', 'മുനിസിപ്പാലിറ്റി', 'കോർപ്പറേഷൻ', 'panchayat', 'municipality', 'corporation']],
  ['phone', ['ഫോൺ', 'മൊബൈൽ', 'നമ്പർ', 'phone', 'mobile', 'number']],
  ['name', ['പേര്', 'name', 'peru']],
  ['address', ['വിലാസം', 'അഡ്രസ്', 'address', 'vilasam']],
  ['since', ['എത്ര നാൾ', 'ദിവസം', 'ആഴ്ച', 'മാസം', 'എപ്പോൾ', 'how long', 'days', 'weeks', 'months', 'when', 'date']],
  ['problem', ['പ്രശ്നം', 'പരാതി', 'problem', 'complaint']],
];

/** Which fact a correction names: "പേര് മാറ്റണം" gives 'name'. */
export function fieldMentioned(text) {
  const t = ` ${String(text || '').toLowerCase()} `;
  const hit = FIELD_WORDS.find(([, words]) => words.some((w) => t.includes(w)));
  return hit ? hit[0] : null;
}

export { choiceLabel };
