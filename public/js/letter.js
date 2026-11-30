// The formal letter, addressed to the office that handles the problem.
//
//   street light, waste, road, stray dogs, anything else
//                 -> Secretary of the panchayat / municipality / corporation
//   water         -> Assistant Engineer, Kerala Water Authority (copy to the Secretary)
//   lost, found   -> Station House Officer of the police station

import { localBodyName, wardRep, sinceText, formatDate, choiceOf } from './format.js';

const LABELS = {
  ml: {
    from: 'അയയ്ക്കുന്നത്',
    to: 'സ്വീകർത്താവ്',
    subject: 'വിഷയം:',
    salutation: 'ബഹുമാനപ്പെട്ട സർ/മാഡം,',
    closing: 'വിശ്വസ്തതയോടെ,',
    place: 'സ്ഥലം:',
    date: 'തീയതി:',
    copy: 'പകർപ്പ്:',
    ward: 'വാർഡ്',
    phone: 'ഫോൺ:',
  },
  en: {
    from: 'From',
    to: 'To',
    subject: 'Subject:',
    salutation: 'Respected Sir/Madam,',
    closing: 'Yours faithfully,',
    place: 'Place:',
    date: 'Date:',
    copy: 'Copy to:',
    ward: 'Ward',
    phone: 'Phone:',
  },
};

// subject(W), paragraph(W, S, D), request. W = ward, S = since text, D = detail.
const TEXT = {
  ml: {
    streetlight: [
      (w) => `വാർഡ് ${w}-ലെ തെരുവുവിളക്ക് പ്രവർത്തിക്കാത്തത് സംബന്ധിച്ച്`,
      (w, s) => `വാർഡ് ${w}-ൽ എന്റെ വീടിന് സമീപമുള്ള തെരുവുവിളക്ക് ${s} പ്രവർത്തിക്കുന്നില്ല. രാത്രിയിൽ വഴി ഇരുട്ടിലാകുന്നതിനാൽ കാൽനടയാത്രക്കാർക്കും വാഹനയാത്രക്കാർക്കും വലിയ ബുദ്ധിമുട്ടും സുരക്ഷാഭീഷണിയും നേരിടുന്നു.`,
      'ആയതിനാൽ തെരുവുവിളക്ക് എത്രയും വേഗം നന്നാക്കുന്നതിന് ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്ന് താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
    leak: [
      (w) => `വാർഡ് ${w}-ൽ കുടിവെള്ള പൈപ്പ് പൊട്ടി ജലം പാഴാകുന്നത് സംബന്ധിച്ച്`,
      (w, s) => `വാർഡ് ${w}-ൽ എന്റെ വീടിന് സമീപം കുടിവെള്ള പൈപ്പ് പൊട്ടി ${s} വെള്ളം പാഴായിക്കൊണ്ടിരിക്കുന്നു. ഇതുമൂലം പ്രദേശത്ത് കുടിവെള്ളക്ഷാമവും റോഡിൽ വെള്ളക്കെട്ടും ഉണ്ടാകുന്നു.`,
      'ആയതിനാൽ പൈപ്പ് എത്രയും വേഗം അറ്റകുറ്റപ്പണി നടത്തുന്നതിന് ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്ന് താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
    water: [
      (w) => `വാർഡ് ${w}-ൽ കുടിവെള്ള വിതരണം മുടങ്ങിയത് സംബന്ധിച്ച്`,
      (w, s) => `വാർഡ് ${w}-ൽ ഞങ്ങളുടെ പ്രദേശത്ത് ${s} കുടിവെള്ളം ലഭിക്കുന്നില്ല. ഇതുമൂലം കുടുംബങ്ങൾ ദൈനംദിന ആവശ്യങ്ങൾക്ക് വലിയ ബുദ്ധിമുട്ട് അനുഭവിക്കുന്നു.`,
      'ആയതിനാൽ കുടിവെള്ള വിതരണം എത്രയും വേഗം പുനഃസ്ഥാപിക്കുന്നതിന് ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്ന് താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
    waste: [
      (w) => `വാർഡ് ${w}-ൽ മാലിന്യം ശേഖരിക്കാത്തത് സംബന്ധിച്ച്`,
      (w, s) => `വാർഡ് ${w}-ൽ ഞങ്ങളുടെ പ്രദേശത്ത് ${s} മാലിന്യം ശേഖരിക്കുന്നില്ല. മാലിന്യം കുന്നുകൂടി ദുർഗന്ധവും കൊതുകുശല്യവും പകർച്ചവ്യാധി ഭീഷണിയും ഉണ്ടാകുന്നു.`,
      'ആയതിനാൽ ഹരിതകർമ്മസേന മുഖേന മാലിന്യം കൃത്യമായി ശേഖരിക്കുന്നതിന് ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്ന് താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
    road: [
      (w) => `വാർഡ് ${w}-ലെ റോഡ് തകർന്നത് സംബന്ധിച്ച്`,
      (w, s) => `വാർഡ് ${w}-ൽ എന്റെ വീടിന് സമീപമുള്ള റോഡ് ${s} തകർന്ന് കുഴികൾ നിറഞ്ഞ നിലയിലാണ്. ഇതുമൂലം കാൽനടയാത്രക്കാർക്കും വാഹനങ്ങൾക്കും അപകടസാധ്യത വർധിച്ചിരിക്കുന്നു.`,
      'ആയതിനാൽ റോഡ് എത്രയും വേഗം അറ്റകുറ്റപ്പണി നടത്തി ഗതാഗതയോഗ്യമാക്കുന്നതിന് ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്ന് താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
    dogs: [
      (w) => `വാർഡ് ${w}-ലെ തെരുവുനായ ശല്യം സംബന്ധിച്ച്`,
      (w, s) => `വാർഡ് ${w}-ൽ ഞങ്ങളുടെ പ്രദേശത്ത് ${s} തെരുവുനായ ശല്യം രൂക്ഷമാണ്. കുട്ടികൾക്കും പ്രായമായവർക്കും വഴിയിലൂടെ സുരക്ഷിതമായി നടക്കാൻ കഴിയാത്ത സ്ഥിതിയാണ്.`,
      'ആയതിനാൽ തെരുവുനായ ശല്യം നിയന്ത്രിക്കുന്നതിന് ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്ന് താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
    lost: [
      () => 'സാധനം നഷ്ടപ്പെട്ടത് സംബന്ധിച്ച്',
      (w, s, d) => `${s} എന്റെ ഒരു സാധനം നഷ്ടപ്പെട്ടു. വിവരങ്ങൾ: "${d}".`,
      'ഇത് കണ്ടെത്തുന്നതിന് ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്നും, ലഭിക്കുന്നപക്ഷം മുകളിൽ നൽകിയ ഫോൺ നമ്പറിൽ എന്നെ അറിയിക്കണമെന്നും താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
    found: [
      () => 'കളഞ്ഞുകിട്ടിയ സാധനം സംബന്ധിച്ച്',
      (w, s, d) => `${s} എനിക്ക് ഒരു സാധനം കളഞ്ഞുകിട്ടി. വിവരങ്ങൾ: "${d}".`,
      'ഇതിന്റെ യഥാർത്ഥ ഉടമയെ കണ്ടെത്തി തിരികെ ഏൽപ്പിക്കുന്നതിനായി ഇത് സ്റ്റേഷനിൽ ഹാജരാക്കാൻ ഞാൻ തയ്യാറാണ്. ഇക്കാര്യത്തിൽ ആവശ്യമായ നിർദ്ദേശം നൽകണമെന്ന് അപേക്ഷിക്കുന്നു.',
    ],
    other: [
      (w) => `വാർഡ് ${w}-ലെ ഒരു പൊതുപ്രശ്നം സംബന്ധിച്ച്`,
      (w, s, d) => `വാർഡ് ${w}-ൽ ഞങ്ങളുടെ പ്രദേശത്ത് ${s} താഴെ പറയുന്ന പ്രശ്നം നിലനിൽക്കുന്നു: "${d}".`,
      'ആയതിനാൽ ഇക്കാര്യത്തിൽ ആവശ്യമായ നടപടി സ്വീകരിക്കണമെന്ന് താഴ്മയായി അപേക്ഷിക്കുന്നു.',
    ],
  },
  en: {
    streetlight: [
      (w) => `Non-functional street light in Ward ${w}`,
      (w, s) => `The street light near my house in Ward ${w} has not been working ${s}. With the road dark at night, pedestrians and motorists face great difficulty and a real safety risk.`,
      'I therefore request you to take the necessary steps to repair the street light at the earliest.',
    ],
    leak: [
      (w) => `Leaking drinking water pipe in Ward ${w}`,
      (w, s) => `A drinking water pipe near my house in Ward ${w} has burst and has been leaking ${s}, wasting a large amount of water. This is causing a shortage of drinking water in the area and waterlogging on the road.`,
      'I therefore request you to take the necessary steps to repair the pipe at the earliest.',
    ],
    water: [
      (w) => `Disruption of drinking water supply in Ward ${w}`,
      (w, s) => `Our area in Ward ${w} has had no drinking water supply ${s}. Families are struggling to meet their daily needs.`,
      'I therefore request you to take the necessary steps to restore the drinking water supply at the earliest.',
    ],
    waste: [
      (w) => `Waste not being collected in Ward ${w}`,
      (w, s) => `Waste has not been collected from our area in Ward ${w} ${s}. It is piling up, causing a foul smell, mosquitoes and a risk of disease.`,
      'I therefore request you to take the necessary steps to have the waste collected regularly through the Haritha Karma Sena.',
    ],
    road: [
      (w) => `Damaged road in Ward ${w}`,
      (w, s) => `The road near my house in Ward ${w} has been badly damaged and full of potholes ${s}. It has become dangerous for pedestrians and vehicles alike.`,
      'I therefore request you to take the necessary steps to repair the road and make it safe at the earliest.',
    ],
    dogs: [
      (w) => `Stray dog menace in Ward ${w}`,
      (w, s) => `The stray dog menace in our area in Ward ${w} has been severe ${s}. Children and elderly people are unable to walk on the road safely.`,
      'I therefore request you to take the necessary steps to control the stray dog menace.',
    ],
    lost: [
      () => 'Report of a lost article',
      (w, s, d) => `I lost an article ${s}. Details: "${d}".`,
      'I request you to take the necessary steps to trace it, and to inform me at the phone number given above if it is found.',
    ],
    found: [
      () => 'Report of a found article',
      (w, s, d) => `I found an article ${s}. Details: "${d}".`,
      'I am ready to hand it over at the station so that it can be returned to its rightful owner. Kindly advise me on how to proceed.',
    ],
    other: [
      (w) => `A civic issue in Ward ${w}`,
      (w, s, d) => `The following problem has existed in our area in Ward ${w} ${s}: "${d}".`,
      'I therefore request you to take the necessary action in this matter.',
    ],
  },
};

const OFFICES = {
  secretary: ['സെക്രട്ടറി', 'The Secretary'],
  engineer: ['അസിസ്റ്റന്റ് എഞ്ചിനീയർ', 'The Assistant Engineer'],
  kwa: ['കേരള വാട്ടർ അതോറിറ്റി', 'Kerala Water Authority'],
  section: ['സെക്ഷൻ', 'Section'],
  sho: ['സ്റ്റേഷൻ ഹൗസ് ഓഫീസർ', 'The Station House Officer'],
  police: ['പോലീസ് സ്റ്റേഷൻ', 'Police Station'],
};

/** Which office the letter goes to: 'localBody', 'water' or 'police'. */
export function officeKind(facts) {
  if (facts.problem === 'water') return 'water';
  if (facts.problem === 'lost' || facts.problem === 'found') return 'police';
  return 'localBody';
}

/** The "To" lines and the "Copy to" lines. */
export function addressee(facts, lang) {
  const i = lang === 'en' ? 1 : 0;
  const body = facts.localBody || { name: '', kind: 'panchayat' };
  const secretary = [OFFICES.secretary[i], localBodyName(body, lang)];
  const rep = `${wardRep(body, lang)}, ${LABELS[lang === 'en' ? 'en' : 'ml'].ward} ${facts.ward}`;
  switch (officeKind(facts)) {
    case 'water':
      return {
        to: [OFFICES.engineer[i], OFFICES.kwa[i], `${body.name} ${OFFICES.section[i]}`],
        copy: [secretary.join(', '), rep],
      };
    case 'police':
      return { to: [OFFICES.sho[i], `${body.name} ${OFFICES.police[i]}`], copy: [] };
    default:
      return { to: secretary, copy: [rep] };
  }
}

/** The letter as parts, for the page to lay out and for plain text. */
export function buildLetter(facts, lang = 'ml', date = new Date()) {
  const l = lang === 'en' ? 'en' : 'ml';
  const labels = LABELS[l];
  const [subject, paragraph, request] = TEXT[l][choiceOf(facts)] || TEXT[l].other;
  const since = sinceText(facts.since, facts.problem, l);
  const { to, copy } = addressee(facts, l);
  return {
    lang: l,
    labels,
    from: [
      facts.name,
      facts.address,
      `${labels.ward} ${facts.ward}, ${localBodyName(facts.localBody, l)}`,
      `${labels.phone} ${facts.phone}`,
    ],
    to,
    subject: subject(facts.ward),
    salutation: labels.salutation,
    paragraphs: [paragraph(facts.ward, since, facts.detail || facts.said), request],
    closing: labels.closing,
    name: facts.name,
    place: facts.localBody ? facts.localBody.name : '',
    date: formatDate(date),
    copy,
  };
}

/** The letter as plain text, for WhatsApp. */
export function letterText(letter) {
  const { labels } = letter;
  const blocks = [
    [labels.from, ...letter.from].join('\n'),
    [labels.to, ...letter.to].join('\n'),
    `${labels.subject} ${letter.subject}`,
    letter.salutation,
    ...letter.paragraphs,
    [letter.closing, letter.name].join('\n'),
    [`${labels.place} ${letter.place}`, `${labels.date} ${letter.date}`].join('\n'),
  ];
  if (letter.copy.length) blocks.push([labels.copy, ...letter.copy].join('\n'));
  return blocks.join('\n\n');
}

/** A wa.me link that opens WhatsApp with the letter filled in. */
export const whatsappLink = (letter) => `https://wa.me/?text=${encodeURIComponent(letterText(letter))}`;
