// The page: wires the conversation (flow.js) to the microphone, the voice,
// the text box and the screens. All decisions live in flow.js and letter.js.

import {
  startFacts, nextField, applyAnswer, chooseProblem, clearField, question, join, ack,
  summaryRows, readBack, fieldMentioned, progress,
} from './flow.js';
import { yesNo } from './understand.js';
import { PROBLEM_CHOICES, choiceLabel } from './format.js';
import { buildLetter, whatsappLink } from './letter.js';
import { createListener, createSpeaker } from './speech.js';
import { quickHelp, wantsLetter } from './quickfix.js';

const $ = (selector) => document.querySelector(selector);
const el = {
  screens: { start: $('#start'), quick: $('#quick'), ask: $('#chat'), review: $('#review'), letter: $('#letter') },
  quickHelp: $('#quick-help'),
  sheetRows: $('#sheet-rows'),
  sheetCount: $('#sheet-count'),
  progress: $('#progress'),
  letterHelp: $('#letter-help'),
  log: $('#log'),
  rows: $('#rows'),
  paper: $('#paper'),
  dock: $('#dock'),
  prompt: $('#prompt'),
  choices: $('#choices'),
  live: $('#live'),
  mic: $('#mic'),
  status: $('#status'),
  form: $('#typed'),
  input: $('#answer'),
  notice: $('#notice'),
  micWrap: $('#mic-wrap'),
  speakLang: $('.speak-lang'),
  voice: $('#voice'),
  whatsapp: $('#whatsapp'),
};

const state = {
  stage: 'start', // start | quick | ask | review | letter
  facts: null,
  field: null,
  attempt: 0,
  letterLang: 'ml',
  quickOffered: false,
  hearLang: localStorage.getItem('apeksha.hear') || 'ml-IN',
  autoListen: true,
};

const STATUS = {
  idle: ['മൈക്കിൽ തൊട്ട് സംസാരിക്കൂ', 'Tap the mic'],
  listening: ['കേൾക്കുന്നു… സാവധാനം പറയാം', 'Take your time'],
  speaking: ['ചോദിക്കുന്നു…', 'Tap to answer now'],
};

// ---------------------------------------------------------------- speech

const speaker = createSpeaker();
const listener = createListener({
  onInterim: (text) => {
    el.live.textContent = text;
  },
  onFinal: (text) => {
    el.live.textContent = '';
    handle(text);
  },
  onState: (s) => setStatus(s),
  onError: (code) => {
    el.live.textContent = '';
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      state.autoListen = false;
      notice('മൈക്ക് അനുവദിച്ചിട്ടില്ല. ഉത്തരങ്ങൾ ടൈപ്പ് ചെയ്യാം. · Microphone blocked: you can type your answers.');
    } else if (code === 'no-speech') {
      el.live.textContent = 'ഒന്നും കേട്ടില്ല. വീണ്ടും മൈക്കിൽ തൊടൂ. · Heard nothing, tap the mic to try again.';
    } else if (code === 'network') {
      notice('ശബ്ദം തിരിച്ചറിയാൻ ഇന്റർനെറ്റ് വേണം. · Speech recognition needs an internet connection.');
    } else if (code === 'language-not-supported') {
      notice('ഈ ബ്രൗസറിൽ ഈ ഭാഷ ലഭ്യമല്ല; English തിരഞ്ഞെടുക്കൂ. · This browser can’t listen in this language; try English.');
    }
  },
});

if (listener) listener.setLang(state.hearLang);
else {
  // No listening here: the round button only sends what is typed.
  document.body.classList.add('no-voice');
  el.status.hidden = true;
  el.speakLang.hidden = true;
  notice('ഈ ബ്രൗസറിൽ ശബ്ദം കേൾക്കാൻ കഴിയില്ല. Chrome ഉപയോഗിക്കൂ, അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ. · This browser can’t listen: use Chrome, or type.');
}

function setStatus(s) {
  el.micWrap.classList.toggle('listening', s === 'listening');
  el.micWrap.classList.toggle('speaking', s === 'speaking');
  const [ml, en] = STATUS[s] || STATUS.idle;
  el.status.innerHTML = '';
  el.status.append(ml, ' ', Object.assign(document.createElement('span'), { textContent: en }));
}

const speakIn = () => (state.hearLang === 'en-IN' ? 'en' : 'ml');

/** Show and speak a message from the app, then listen for the answer. */
async function say(message, { listen = true } = {}) {
  if (listener) listener.cancel();
  bubble('app', message);
  showPrompt(message);
  setStatus('speaking');
  const spoken = await speaker.say(message, speakIn());
  if (!listener?.listening) setStatus('idle');
  // Only listen on if the voice finished (not interrupted by a tap or typing).
  if (listen && (spoken || speaker.muted || !speaker.available)) maybeListen();
}

function maybeListen() {
  if (!listener || !state.autoListen || document.activeElement === el.input) return;
  if (state.stage === 'ask' || state.stage === 'review') listener.start();
}

// The round button speaks, or sends when something is typed (as in WhatsApp).
el.mic.addEventListener('click', () => {
  if (el.input.value.trim() || !listener) return el.form.requestSubmit();
  if (listener.listening) return listener.stop();
  speaker.stop();
  state.autoListen = true;
  listener.start();
});

// ---------------------------------------------------------------- conversation

/** Every answer, spoken or typed, comes through here. */
function handle(raw) {
  const text = String(raw || '').trim();
  if (!text) return;
  bubble('user', { ml: text });
  if (state.stage === 'start') return begin(text);
  if (state.stage === 'quick') return afterQuick(text);
  if (state.stage === 'ask') return answer(text);
  if (state.stage === 'review') return confirmBy(text);
}

function begin(text) {
  state.facts = startFacts(text);
  show('ask');
  // An unclear first sentence counts as one try at the problem.
  state.attempt = state.facts.problem ? 0 : 1;
  proceed(state.facts.problem ? ack(state.facts) : null);
}

function answer(text) {
  const res = applyAnswer(state.facts, state.field, text, state.attempt);
  if (res.ok) {
    state.facts = res.facts;
    state.attempt = 0;
  } else {
    state.attempt += 1;
  }
  proceed();
}

/** Ask the next missing thing, or read everything back when nothing is. */
function proceed(prefix = null) {
  // Once the problem is known: if a phone call usually fixes it, say so first.
  if (state.facts.problem && !state.quickOffered) {
    state.quickOffered = true;
    const help = quickHelp(state.facts);
    if (help?.kind === 'call') return offerQuick(help);
  }
  const field = nextField(state.facts);
  if (!field) return review(prefix);
  state.stage = 'ask';
  state.field = field;
  show('ask');
  showChoices(field === 'problem');
  inputFor(field);
  say(join(prefix, question(field, state.facts, { retry: state.attempt > 0 })));
}

function offerQuick(help) {
  state.stage = 'quick';
  state.field = null;
  showChoices(false);
  inputFor(null);
  renderHelp(el.quickHelp, help);
  show('quick');
  // No listening afterwards: they are probably about to make the call.
  say(join(help.say, {
    ml: 'കത്ത് വേണമെങ്കിൽ "കത്ത്" എന്ന് പറയൂ.',
    en: 'If you want the letter anyway, say "letter".',
  }), { listen: false });
}

function afterQuick(text) {
  if (wantsLetter(text) || yesNo(text) === 'yes') return continueToLetter();
  say({ ml: 'കത്ത് വേണമെങ്കിൽ "കത്ത്" എന്ന് പറയൂ, അല്ലെങ്കിൽ താഴെയുള്ള ബട്ടൺ അമർത്തൂ.', en: 'Say "letter" to write it, or tap the button below.' }, { listen: false });
}

function continueToLetter() {
  proceed({ ml: 'ശരി, കത്ത് എഴുതാം.', en: "Okay, let's write the letter." });
}

/** Call buttons and steps; used before the letter and beside it. */
function renderHelp(container, help) {
  const node = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });
  container.replaceChildren();
  container.append(node('h2', 'help-title', help.title.ml), node('p', 'help-en', help.title.en));
  if (help.kind === 'tip') container.append(node('p', 'help-more', help.say.ml));
  const contacts = node('div', 'contacts');
  for (const c of help.contacts) {
    const a = node('a', `contact${c.href.startsWith('tel:') ? ' call' : ''}`);
    a.href = c.href;
    if (!c.href.startsWith('tel:')) Object.assign(a, { target: '_blank', rel: 'noopener' });
    const go = c.href.startsWith('tel:') ? 'വിളിക്കൂ' : 'തുറക്കൂ';
    a.setAttribute('aria-label', `${c.en}: ${c.number}`);
    a.append(
      node('span', 'contact-number', c.number),
      node('span', 'contact-label', c.ml),
      node('span', 'contact-en', c.en),
      node('span', 'contact-go', go),
    );
    contacts.append(a);
  }
  const steps = node('ul', 'steps');
  for (const step of help.steps) {
    const li = node('li', '', step.ml);
    li.append(node('span', '', step.en));
    steps.append(li);
  }
  container.append(contacts, steps);
}

function review(prefix = null) {
  state.stage = 'review';
  state.field = null;
  showChoices(false);
  inputFor(null);
  renderRows();
  show('review');
  say(join(prefix, readBack(state.facts)));
}

function confirmBy(text) {
  const verdict = yesNo(text);
  const field = fieldMentioned(text);
  if (verdict === 'yes' && !field) return writeLetter();
  if (field && field !== 'problem' || field === 'problem' && verdict !== 'yes') return edit(field);
  if (verdict === 'no') {
    return say({
      ml: 'ഏത് വിവരമാണ് മാറ്റേണ്ടത്? അതിന് നേരെയുള്ള "മാറ്റുക" അമർത്തൂ, അല്ലെങ്കിൽ പേര്, ഫോൺ എന്നിങ്ങനെ പറയൂ.',
      en: 'What should change? Tap "Change" next to it, or say name, phone, and so on.',
    });
  }
  return say({ ml: '"ശരി" എന്നോ "മാറ്റണം" എന്നോ പറയൂ.', en: 'Please say "yes" or "change".' });
}

function edit(field) {
  state.facts = clearField(state.facts, field);
  state.attempt = 0;
  proceed();
}

function writeLetter() {
  if (listener) listener.cancel();
  state.stage = 'letter';
  renderLetter();
  const help = quickHelp(state.facts);
  el.letterHelp.hidden = !help;
  if (help) renderHelp(el.letterHelp, help);
  show('letter');
  speaker.say({
    ml: 'കത്ത് തയ്യാറാണ്. പ്രിന്റ് ചെയ്യുകയോ വാട്സ്ആപ്പിൽ അയയ്ക്കുകയോ ചെയ്യാം.',
    en: 'Your letter is ready. You can print it or share it on WhatsApp.',
  }, speakIn());
}

function restart() {
  speaker.stop();
  if (listener) listener.cancel();
  Object.assign(state, { stage: 'start', facts: null, field: null, attempt: 0, letterLang: 'ml', quickOffered: false });
  el.log.replaceChildren();
  el.live.textContent = '';
  el.prompt.hidden = true;
  showChoices(false);
  inputFor(null);
  show('start');
  setStatus('idle');
}

// ---------------------------------------------------------------- rendering

function show(name) {
  for (const [key, section] of Object.entries(el.screens)) section.hidden = key !== name;
  document.body.dataset.stage = name;
  renderSheet();
  if (name !== 'ask') window.scrollTo({ top: 0 });
}

function bubble(who, message) {
  const li = document.createElement('li');
  li.className = `from-${who}`;
  li.append(Object.assign(document.createElement('p'), { textContent: message.ml }));
  if (message.en) li.append(Object.assign(document.createElement('p'), { className: 'en', textContent: message.en }));
  el.log.append(li);
  // The dock ends the page, so the page's bottom puts the newest message just above it.
  requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
}

function showPrompt(message) {
  el.prompt.hidden = false;
  el.prompt.querySelector('.prompt-ml').textContent = message.ml;
  el.prompt.querySelector('.prompt-en').textContent = message.en;
}

function showChoices(visible) {
  el.choices.hidden = !visible;
  if (!visible || el.choices.childElementCount) return;
  for (const choice of PROBLEM_CHOICES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.choice = choice;
    button.append(choiceLabel(choice, 'ml'), Object.assign(document.createElement('span'), { textContent: choiceLabel(choice, 'en') }));
    el.choices.append(button);
  }
}

el.choices.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-choice]');
  if (!button || state.stage !== 'ask') return;
  const { choice } = button.dataset;
  bubble('user', { ml: choiceLabel(choice, 'ml') });
  state.facts = chooseProblem(state.facts, choice);
  state.attempt = 0;
  proceed();
});

const INPUTS = {
  ward: { type: 'text', inputMode: 'numeric', placeholder: 'വാർഡ് നമ്പർ · Ward number' },
  phone: { type: 'tel', inputMode: 'tel', placeholder: '10 അക്ക മൊബൈൽ നമ്പർ · 10-digit mobile' },
  name: { type: 'text', inputMode: 'text', placeholder: 'പേര് · Name' },
  address: { type: 'text', inputMode: 'text', placeholder: 'വീട്ടുപേര്, സ്ഥലം · House name, place' },
  localBody: { type: 'text', inputMode: 'text', placeholder: 'പഞ്ചായത്ത് · Panchayat' },
  since: { type: 'text', inputMode: 'text', placeholder: 'ഉദാ: 2 ആഴ്ച · e.g. 2 weeks' },
};
const DEFAULT_INPUT = { type: 'text', inputMode: 'text', placeholder: 'അല്ലെങ്കിൽ ഇവിടെ ടൈപ്പ് ചെയ്യൂ · or type here' };

function inputFor(field) {
  Object.assign(el.input, INPUTS[field] || DEFAULT_INPUT);
  el.input.autocomplete = { name: 'name', phone: 'tel-national', address: 'street-address' }[field] || 'off';
}

/** Rows of the application, with a Change button on each when asked for. */
function fillRows(container, rowClass, { changeable = false, current = null } = {}) {
  container.replaceChildren();
  for (const row of summaryRows(state.facts || {}, 'ml')) {
    const wrap = document.createElement('div');
    wrap.className = rowClass;
    if (row.field === current) wrap.setAttribute('aria-current', 'step');
    const dt = document.createElement('dt');
    dt.textContent = row.label;
    const dd = document.createElement('dd');
    dd.textContent = row.value ?? '—';
    if (row.value === null) dd.className = 'empty';
    wrap.append(dt, dd);
    if (changeable) {
      const change = document.createElement('button');
      change.type = 'button';
      change.className = 'change';
      change.dataset.field = row.field;
      change.textContent = 'മാറ്റുക';
      change.setAttribute('aria-label', `മാറ്റുക: ${row.label}`);
      wrap.append(change);
    }
    container.append(wrap);
  }
}

function renderRows() {
  fillRows(el.rows, 'row', { changeable: true });
}

/** The application panel beside the conversation, and the progress line on a phone. */
function renderSheet() {
  const { done, total } = progress(state.facts);
  fillRows(el.sheetRows, 'sheet-row', {
    changeable: state.stage === 'review',
    current: state.stage === 'ask' ? state.field : null,
  });
  el.sheetCount.textContent = `${done} / ${total} വിവരങ്ങൾ · ${done} of ${total} details`;
  const track = Object.assign(document.createElement('span'), { className: 'track' });
  const fill = Object.assign(document.createElement('span'), { className: 'fill' });
  fill.style.width = `${Math.round((done / total) * 100)}%`;
  track.append(fill);
  el.progress.replaceChildren(`${done} / ${total}`, track);
}

for (const list of [el.rows, el.sheetRows]) list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-field]');
  if (!button) return;
  bubble('user', { ml: `${button.getAttribute('aria-label')}` });
  edit(button.dataset.field);
});

function renderLetter() {
  const letter = buildLetter(state.facts, state.letterLang, new Date());
  const { labels } = letter;
  const node = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });
  const block = (title, lines, className) => {
    const div = node('div', `block ${className}`);
    div.append(node('p', 'block-title', title));
    for (const line of lines) div.append(node('p', 'line', line));
    return div;
  };

  const paper = el.paper;
  paper.replaceChildren();
  paper.lang = letter.lang;
  paper.append(
    block(labels.from, letter.from, 'from'),
    block(labels.to, letter.to, 'to'),
  );
  const subject = node('p', 'subject');
  subject.append(node('strong', '', labels.subject), ' ', letter.subject);
  paper.append(subject, node('p', 'salutation', letter.salutation));
  for (const text of letter.paragraphs) paper.append(node('p', 'body', text));

  const foot = node('div', 'foot');
  const meta = node('div', 'meta');
  meta.append(node('p', '', `${labels.place} ${letter.place}`), node('p', '', `${labels.date} ${letter.date}`));
  const sign = node('div', 'sign');
  sign.append(node('p', '', letter.closing), node('p', 'sign-space', ''), node('p', 'sign-name', letter.name));
  foot.append(meta, sign);
  paper.append(foot);
  if (letter.copy.length) paper.append(block(labels.copy, letter.copy, 'copy'));

  el.whatsapp.href = whatsappLink(letter);
  for (const button of document.querySelectorAll('.toggle button')) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === state.letterLang));
  }
  document.title = `${letter.subject} · Apeksha`;
}

// ---------------------------------------------------------------- controls

el.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = el.input.value;
  el.input.value = '';
  showTyping();
  handle(text);
});

/** Swap the mic for a send arrow while there is typed text. */
function showTyping() {
  const typing = Boolean(el.input.value.trim()) || !listener;
  el.micWrap.classList.toggle('typing', typing);
  el.mic.setAttribute('aria-label', typing ? 'Send' : 'Tap and speak');
}
el.input.addEventListener('input', showTyping);

// Typing means not speaking: stop listening so the two don't race.
el.input.addEventListener('focus', () => {
  if (listener) listener.cancel();
  speaker.stop();
});

$('#examples').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) handle(button.textContent);
});

$('#confirm').addEventListener('click', writeLetter);
$('#quick-letter').addEventListener('click', () => {
  bubble('user', { ml: 'കത്ത് വേണം', en: 'Write the letter' });
  continueToLetter();
});
$('#quick-done').addEventListener('click', restart);
$('#change').addEventListener('click', () => confirmBy('മാറ്റണം'));
$('#print').addEventListener('click', () => window.print());
$('#edit').addEventListener('click', () => review());
$('#restart').addEventListener('click', restart);
document.querySelector('.brand').addEventListener('click', (event) => {
  event.preventDefault();
  restart();
});

document.querySelector('.toggle').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-lang]');
  if (!button) return;
  state.letterLang = button.dataset.lang;
  renderLetter();
});

function renderHearLang() {
  for (const button of el.speakLang.querySelectorAll('button[data-hear]')) {
    button.setAttribute('aria-pressed', String(button.dataset.hear === state.hearLang));
  }
}
el.speakLang.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-hear]');
  if (!button || button.dataset.hear === state.hearLang) return;
  state.hearLang = button.dataset.hear;
  localStorage.setItem('apeksha.hear', state.hearLang);
  if (listener) {
    listener.cancel();
    listener.setLang(state.hearLang);
  }
  renderHearLang();
});

el.voice.addEventListener('click', () => {
  speaker.setMuted(!speaker.muted);
  el.voice.setAttribute('aria-pressed', String(!speaker.muted));
});

function notice(text) {
  const close = Object.assign(document.createElement('button'), { type: 'button', textContent: 'അടയ്ക്കുക · Close' });
  close.addEventListener('click', () => {
    el.notice.hidden = true;
  });
  el.notice.replaceChildren(Object.assign(document.createElement('span'), { textContent: text }), close);
  el.notice.hidden = false;
}

// Tell people once when the device can't speak Malayalam, so English
// questions aren't a surprise. Voices load late in Chrome, so wait a moment.
setTimeout(() => {
  if (speaker.available && !speaker.hasMalayalam && state.hearLang === 'ml-IN') {
    notice('ഈ ഉപകരണത്തിൽ മലയാളം ശബ്ദമില്ല; ചോദ്യങ്ങൾ ഇംഗ്ലീഷിൽ കേൾക്കാം. · No Malayalam voice here, so questions are read in English.');
  }
}, 1500);

renderHearLang();
renderSheet();
showTyping();
setStatus('idle');
