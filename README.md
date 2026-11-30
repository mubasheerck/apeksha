# Apeksha

You speak the problem, it writes the application.

Apeksha is a voice-first web app for people in Kerala who need to hand in a
written complaint or application to a local office: a streetlight that doesn't
work, a leaking water pipe, waste that isn't collected, a damaged road, stray
dogs, something lost or found. You say the problem in Malayalam, Manglish or
English. The app asks for whatever is missing, reads it back, and produces a
formal letter addressed to the right office, ready to print or share on
WhatsApp.

Built for Round 2 of the Scaler x Wispr Flow program (theme: public
infrastructure and civic services).

## Run it

```bash
docker compose up
```

Then open http://localhost:8080 in Chrome.

No secret keys are needed. Listening uses the browser's built-in speech
recognition, and speaking back uses the device's own voice. Every question can
also be answered by typing.

## Best on an Android phone

Apeksha works best in Chrome on an Android phone. There, Chrome listens
through the phone's own Google speech recognition, the same one the keyboard's
mic uses, and it handles Malayalam and Manglish well. Most Android phones
also have a Malayalam voice, so the questions are spoken in Malayalam.

In a desktop or laptop browser it works, but it may mishear some words,
especially names, place names and Manglish, and the questions may be spoken in
English. Nothing is lost when it mishears: every answer shows on screen as it
is heard, is read back before the letter is written, and can be typed or
changed.

**Open it on your phone from this computer.** Phones only allow the
microphone on `https://` pages, so plain `http://` over Wi-Fi won't work.
This one command serves the app over HTTPS on your Wi-Fi address:

```bash
./scripts/phone.sh
```

It prints an address like `https://192.168.1.20:8443`. Open that in Chrome on
a phone on the same Wi-Fi. The certificate is made on your computer, so
Chrome warns about it the first time: tap **Advanced**, then **Proceed**, and
allow the microphone. Stop it with Ctrl+C, then
`docker compose --profile phone down`.

It needs Docker and `openssl`, both standard on macOS and Linux. If the phone
can't reach the page, allow incoming connections for Docker in the computer's
firewall. For a demo without the warning, deploy it instead (below).

## How a complaint goes

1. **Say the problem.** Tap the mic (or type, or tap an example). Whatever the
   first sentence already says (ward, panchayat, how long) is not asked again.
2. **Call first, when a call fixes it.** A street light or a water problem is
   usually fixed by one phone call, so Apeksha shows who to call before writing
   anything: KSEB on 1912 (or WhatsApp 9496001912) for street lights, and the
   Kerala Water Authority on 1916 for leaks and supply. "Still not fixed? Write
   the letter" carries on.
3. **One question at a time, spoken aloud:** name, address, ward number,
   panchayat (or municipality / corporation), how long, and phone number. Lost
   and found also ask what it was and where. An answer that doesn't fit (a
   9-digit phone number, say) is asked again with a hint.
4. **Read back and confirm.** Say "ശരി" / "yes", or "change" or a field
   ("ഫോൺ മാറ്റണം") to fix one thing. Each row also has a Change button.
5. **The letter**, in formal Malayalam with an English version, addressed to:

| Problem | Goes to | Copy to |
|---|---|---|
| Street light, waste, road, stray dogs, anything else | Secretary of the panchayat / municipality / corporation | Ward member (councillor in a town) |
| Water leak or no supply | Assistant Engineer, Kerala Water Authority | Secretary, ward member |
| Lost or found | Station House Officer, police station | |

Print gives a clean A4 page with only the letter. WhatsApp opens with the whole
letter filled in. A lost phone also gets the Sanchar Saathi step for blocking
it, which needs the police complaint this letter makes.

The phone numbers were checked in November 2026 and are listed with their
sources at the top of `public/js/quickfix.js`. Ward members' numbers differ by
ward and have no public list, so the app never invents one.

## Code

Everything is static files in `public/`; there is no server code and no build.

| File | What it does |
|---|---|
| `js/understand.js` | Pulls facts out of mixed Malayalam / Manglish / English text |
| `js/flow.js` | The conversation: next question, what an answer means, read-back |
| `js/quickfix.js` | Who to call first, for problems a call usually fixes |
| `js/letter.js` | The letter and the office it goes to, in both languages |
| `js/format.js` | Shared wording: durations, local body names, labels |
| `js/speech.js` | The browser's speech recognition and voices |
| `js/app.js` | The page: screens, mic, typing, buttons |

The first five are pure functions with no browser APIs, and the tests import
them directly.

## Tests

```bash
npm test                       # node --test 'tests/*.test.js', Node 22+
docker compose run --rm test   # the same, without Node installed
```

## Demo on Cloudflare Pages

Yes, it deploys to Cloudflare Pages as it is. The site is only the static files
in `public/`, with no build step, no server and no keys. Cloudflare serves it
over real HTTPS, so phones allow the microphone with no certificate warning,
which makes it the easiest way to give a demo.

- **From the dashboard:** Workers & Pages → Create → Pages → connect this
  GitHub repo. Leave the build command empty and set the output directory to
  `public`.
- **From the terminal:** `npx wrangler pages deploy` (`wrangler.toml` points it
  at `public/`).

Browser support: listening works best in Chrome on Android, and also works in
Chrome and Edge on a computer. Firefox has no speech recognition, so it falls
back to typing. Safari on iPhone has speech recognition, but check Malayalam on
the actual phone before a demo. Questions are spoken in Malayalam only where
the device has a Malayalam voice; elsewhere they are spoken in English and
shown in both languages.
