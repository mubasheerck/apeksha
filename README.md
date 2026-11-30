# Apeksha

You speak the problem, it writes the application.

Apeksha is a voice-first web app for people in Kerala who need to hand in a
written complaint or application to a local office: a streetlight that doesn't
work, a leaking water pipe, waste that isn't collected, a damaged road, stray
dogs. You say the problem in Malayalam, Manglish or English. The app asks for
whatever is missing, reads it back, and produces a formal letter addressed to
the right office, ready to print or share on WhatsApp.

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

## Tests

```bash
node --test tests/
```
