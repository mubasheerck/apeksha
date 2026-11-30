// The browser's own listening and speaking: no keys, no server of ours.
// Listening is Chrome's SpeechRecognition; speaking is the device's voices.

/**
 * How long the mic waits. Chrome on its own gives up after a few seconds of
 * silence, before people have started or in the pause while they think of a
 * house name, so the listener keeps Chrome listening and decides itself.
 */
export const TIMING = {
  waitForSpeech: 15000, // before the first word
  pauseAfterSpeech: 2500, // silence after the last word that means "done"
  longest: 60000, // one answer, however long
};

/**
 * The words heard so far. Android Chrome repeats the whole sentence in each
 * new result instead of only the new words, so a result that starts with what
 * came before replaces it rather than adding to it.
 */
export function transcriptOf(results) {
  let out = '';
  for (const result of results) {
    const part = String(result[0]?.transcript || '').replace(/\s+/g, ' ').trim();
    if (!part) continue;
    out = out && !part.toLowerCase().startsWith(out.toLowerCase()) ? `${out} ${part}` : part;
  }
  return out;
}

/** Milliseconds until the listener should stop, given when it started and last heard a word. */
export function msLeft({ startedAt, lastHeardAt, now }, timing = TIMING) {
  const hardStop = startedAt + timing.longest;
  const quietStop = lastHeardAt ? lastHeardAt + timing.pauseAfterSpeech : startedAt + timing.waitForSpeech;
  return Math.min(hardStop, quietStop) - now;
}

const joinText = (a, b) => [a, b].filter(Boolean).join(' ');

/**
 * A listener for one answer at a time, or null where the browser has none.
 * handlers: onInterim(text), onFinal(text), onState('listening' | 'idle'), onError(code)
 */
export function createListener(handlers) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return null;
  let session = null;
  let lang = 'ml-IN';

  function start() {
    if (session) return;
    const s = {
      kept: '', // words from earlier Chrome sessions within this answer
      heard: '', // words from the current Chrome session
      startedAt: Date.now(),
      lastHeardAt: 0,
      done: false,
      failed: false,
      rec: null,
      timer: null,
    };
    session = s;

    s.finish = (useWords) => {
      if (s.done) return;
      s.done = true;
      clearTimeout(s.timer);
      try {
        if (useWords) s.rec?.stop();
        else s.rec?.abort();
      } catch { /* already ended */ }
      if (session === s) session = null;
      handlers.onState('idle');
      const words = joinText(s.kept, s.heard);
      if (!useWords) return;
      if (words) handlers.onFinal(words);
      else if (!s.failed) handlers.onError('no-speech');
    };

    const check = () => {
      clearTimeout(s.timer);
      const left = msLeft({ startedAt: s.startedAt, lastHeardAt: s.lastHeardAt, now: Date.now() });
      if (left <= 0) s.finish(true);
      else s.timer = setTimeout(check, left);
    };

    const open = () => {
      const rec = new Recognition();
      s.rec = rec;
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        s.heard = transcriptOf(event.results);
        s.lastHeardAt = Date.now();
        handlers.onInterim(joinText(s.kept, s.heard));
        check();
      };
      rec.onerror = (event) => {
        // Silence is ours to judge; anything else (blocked mic, no network) ends the answer.
        if (event.error === 'no-speech' || event.error === 'aborted') return;
        s.failed = true;
        handlers.onError(event.error);
      };
      rec.onend = () => {
        if (s.done || s.rec !== rec) return;
        if (s.failed) return s.finish(false);
        // Chrome stopped by itself: keep its words and listen on until our own time is up.
        s.kept = joinText(s.kept, s.heard);
        s.heard = '';
        if (msLeft({ startedAt: s.startedAt, lastHeardAt: s.lastHeardAt, now: Date.now() }) <= 0) return s.finish(true);
        try {
          open();
        } catch {
          s.finish(true);
        }
      };
      rec.start();
    };

    try {
      open();
    } catch {
      session = null;
      return;
    }
    handlers.onState('listening');
    check();
  }

  return {
    get listening() {
      return session !== null;
    },
    setLang(next) {
      lang = next;
    },
    start,
    /** Stop and use what was heard so far. */
    stop() {
      session?.finish(true);
    },
    /** Stop and throw away what was heard. */
    cancel() {
      session?.finish(false);
    },
  };
}

const sentences = (text) => String(text).split(/(?<=[.?!।])\s+/).filter((s) => s.trim());

/**
 * Speaks { ml, en } messages: Malayalam when the device has a Malayalam voice
 * and the person is speaking Malayalam, English otherwise.
 */
export function createSpeaker() {
  const synth = window.speechSynthesis;
  let voices = [];
  let muted = false;
  let run = 0;
  const load = () => {
    voices = synth ? synth.getVoices() : [];
  };
  if (synth) {
    load();
    synth.addEventListener?.('voiceschanged', load);
  }
  const voiceFor = (prefix) => {
    const matching = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(prefix));
    return matching.find((v) => v.lang.toLowerCase().includes('in')) || matching[0] || null;
  };

  // One utterance; resolves on end, or after a generous timeout because Chrome
  // sometimes never fires `end`.
  const utter = (text, voice, lang) => new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    if (voice) u.voice = voice;
    u.rate = 0.95;
    const timer = setTimeout(resolve, 2500 + text.length * 110);
    u.onend = u.onerror = () => {
      clearTimeout(timer);
      resolve();
    };
    synth.speak(u);
  });

  return {
    get available() {
      return Boolean(synth);
    },
    get hasMalayalam() {
      load();
      return Boolean(voiceFor('ml'));
    },
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = value;
      if (muted) this.stop();
    },
    /** Resolves true once spoken, false if stopped or muted. */
    async say(message, prefer = 'ml') {
      if (!synth || muted) return false;
      this.stop();
      const mine = ++run;
      load();
      const ml = prefer === 'ml' ? voiceFor('ml') : null;
      const [text, voice, lang] = ml ? [message.ml, ml, 'ml-IN'] : [message.en, voiceFor('en'), 'en-IN'];
      // Short pieces: Chrome cuts off utterances longer than about 15 seconds.
      for (const part of sentences(text)) {
        if (mine !== run) return false;
        await utter(part, voice, lang);
      }
      return mine === run;
    },
    stop() {
      run++;
      if (synth) synth.cancel();
    },
  };
}
