// Some problems are fixed faster by one phone call than by a letter. For
// those, Apeksha says who to call first and keeps the letter as the fallback.
//
// Numbers (checked November 2026):
//   1912         KSEB complaints, free inside Kerala; covers street lights
//   9496001912   KSEB on WhatsApp (KSEB public notice)
//   1916         Kerala Water Authority drinking-water helpline, free, 24 hours
//   sancharsaathi.gov.in  blocks a lost phone across India (needs a police complaint)
//
// A ward member's own number differs in every ward and has no public list, so
// the app points to the panchayat office instead of guessing one.

import { spacedDigits } from './format.js';

const KSEB = {
  ml: 'KSEB പരാതി (സൗജന്യം)', en: 'KSEB complaints (free)', number: '1912', href: 'tel:1912',
};
const KSEB_WHATSAPP = {
  ml: 'KSEB വാട്സ്ആപ്പ്', en: 'KSEB on WhatsApp', number: '9496001912', href: 'https://wa.me/919496001912',
};
const KWA = {
  ml: 'വാട്ടർ അതോറിറ്റി (സൗജന്യം, 24 മണിക്കൂർ)', en: 'Water Authority (free, 24 hours)', number: '1916', href: 'tel:1916',
};

const PHONE_WORDS = ['ഫോൺ', 'മൊബൈൽ', 'phone', 'mobile', 'smartphone', 'iphone'];

const mentionsPhone = (facts) => {
  const text = ` ${`${facts.detail || ''} ${facts.said || ''}`.toLowerCase()} `;
  return PHONE_WORDS.some((w) => (/^[a-z]+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(text) : text.includes(w)));
};

/**
 * Help to offer before (kind 'call') or beside (kind 'tip') the letter, or
 * null. { kind, title: {ml, en}, say: {ml, en}, contacts: [{ml, en, number, href}], steps: [{ml, en}] }
 */
export function quickHelp(facts) {
  if (facts.problem === 'streetlight') {
    return {
      kind: 'call',
      title: { ml: 'ഒരു ഫോൺ കോൾ മതിയാകും', en: 'One phone call usually fixes a street light' },
      say: {
        ml: `തെരുവുവിളക്ക് സാധാരണ ഒരു ഫോൺ കോളിൽ ശരിയാകും. KSEB-യെ ${spacedDigits('1912')} എന്ന നമ്പറിൽ സൗജന്യമായി വിളിക്കാം. എന്നിട്ടും ശരിയായില്ലെങ്കിൽ കത്ത് എഴുതാം.`,
        en: 'A street light is usually fixed with one phone call. Call KSEB free on 1 9 1 2. If it still is not fixed, I can write a letter.',
      },
      contacts: [KSEB, KSEB_WHATSAPP],
      steps: [
        { ml: 'വിളക്കിന് അടുത്തുള്ള ഒരു അടയാളം (കട, ജംഗ്ഷൻ) പറയൂ; പോസ്റ്റിൽ നമ്പർ ഉണ്ടെങ്കിൽ അതും.', en: 'Give a landmark near the light (a shop, a junction), and the number on the pole if there is one.' },
        { ml: 'ചില സ്ഥലങ്ങളിൽ തെരുവുവിളക്ക് പഞ്ചായത്താണ് നോക്കുന്നത്: വാർഡ് മെമ്പറെ അറിയിക്കാം.', en: 'In some places the panchayat looks after street lights: tell your ward member too.' },
      ],
    };
  }
  if (facts.problem === 'water') {
    const leak = facts.leak;
    return {
      kind: 'call',
      title: { ml: 'ഒരു ഫോൺ കോൾ മതിയാകും', en: `One phone call usually fixes ${leak ? 'a leaking pipe' : 'a stopped supply'}` },
      say: {
        ml: `${leak ? 'പൈപ്പ് ചോർച്ച' : 'കുടിവെള്ളം മുടങ്ങിയത്'} സാധാരണ ഒരു ഫോൺ കോളിൽ ശരിയാകും. വാട്ടർ അതോറിറ്റിയെ ${spacedDigits('1916')} എന്ന നമ്പറിൽ സൗജന്യമായി വിളിക്കാം. എന്നിട്ടും ശരിയായില്ലെങ്കിൽ കത്ത് എഴുതാം.`,
        en: `${leak ? 'A leaking pipe' : 'A stopped water supply'} is usually fixed with one phone call. Call the Water Authority free on 1 9 1 6, any time. If it still is not fixed, I can write a letter.`,
      },
      contacts: [KWA],
      steps: [
        leak
          ? { ml: 'ചോർച്ചയുടെ കൃത്യമായ സ്ഥലവും ഒരു അടയാളവും പറയൂ.', en: 'Say exactly where the leak is, with a landmark.' }
          : { ml: 'എത്ര ദിവസമായി വെള്ളം ഇല്ലെന്നും എത്ര വീടുകളെ ബാധിക്കുന്നുവെന്നും പറയൂ.', en: 'Say how long the water has been off and how many houses are affected.' },
        { ml: 'വെള്ളക്കരം ബില്ലിലെ കൺസ്യൂമർ നമ്പർ ഉണ്ടെങ്കിൽ കയ്യിൽ വെക്കൂ.', en: 'Keep the consumer number from your water bill handy, if you have one.' },
      ],
    };
  }
  if (facts.problem === 'lost' && mentionsPhone(facts)) {
    return {
      kind: 'tip',
      title: { ml: 'ഫോൺ ബ്ലോക്ക് ചെയ്യാം', en: 'You can also block the lost phone' },
      say: {
        ml: 'ഫോൺ നഷ്ടപ്പെട്ടാൽ, പോലീസ് പരാതി നൽകിയ ശേഷം sancharsaathi.gov.in-ൽ ഫോൺ ബ്ലോക്ക് ചെയ്യാം.',
        en: 'For a lost phone, after the police complaint you can block it at sancharsaathi.gov.in.',
      },
      contacts: [{ ml: 'സഞ്ചാർ സാഥി: ഫോൺ ബ്ലോക്ക് ചെയ്യാം', en: 'Sanchar Saathi: block the phone', number: 'sancharsaathi.gov.in', href: 'https://sancharsaathi.gov.in/' }],
      steps: [
        { ml: 'ആദ്യം ഈ കത്ത് പോലീസ് സ്റ്റേഷനിൽ നൽകി രസീത് വാങ്ങൂ.', en: 'First hand this letter in at the police station and keep the receipt.' },
        { ml: 'അതേ നമ്പറിൽ പുതിയ സിം എടുക്കൂ; ഫോണിന്റെ IMEI നമ്പർ (ബില്ലിലോ ബോക്സിലോ) കണ്ടെത്തൂ.', en: 'Get a duplicate SIM for your number, and find the IMEI on the bill or box.' },
      ],
    };
  }
  return null;
}

/** "കത്ത് വേണം" / "write the letter": the person wants the letter anyway. */
export function wantsLetter(text) {
  const t = ` ${String(text || '').toLowerCase()} `;
  return ['കത്ത്', 'ലെറ്റർ', 'പരാതി', 'letter', 'complaint', 'kathu', 'write', 'എഴുത', 'ശരിയായില്ല', 'not fixed']
    .some((w) => t.includes(w));
}
