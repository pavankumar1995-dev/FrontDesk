# FrontDesk

An AI phone receptionist for small clinics, built on Twilio Voice. It answers calls, books, reschedules and cancels appointments, answers clinic questions, takes messages, and hands off to a human when it is stuck. A web console shows the calls, calendar and messages.

Built for the Twilio Voice AI hackathon. License: MIT (see LICENSE).

## Why it is safe to run for free
- No paid service is required. The dialog engine is deterministic (rules and slot filling), so it runs with no AI key.
- Phone mode uses plain Twilio Voice (`<Gather input="speech">` and `<Say>`), which works on a Twilio trial account.
- ConversationRelay is optional: set `VOICE_MODE=relay` (needs an upgraded Twilio account).
- An optional LLM assist can be switched on with environment variables only. Nothing is hardcoded.

## Run it
```
npm install
npm run build      # builds the web console
npm start          # http://127.0.0.1:8787
```
Open the console and use "Call simulator". It runs the same engine as real calls.

## Connect a Twilio number (optional)
1. Expose the server with a public HTTPS URL and set `PUBLIC_URL` to it.
2. In the Twilio console, set the number's "A call comes in" webhook to `POST {PUBLIC_URL}/voice`.
3. Trial accounts can only call from verified numbers.

## Configuration (environment variables)
| Variable | Purpose |
| --- | --- |
| `PORT` | Server port, default 8787 |
| `PUBLIC_URL` | Public base URL Twilio can reach |
| `VOICE_MODE` | `relay` for ConversationRelay, default plain Voice |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | Optional LLM assist, off if unset |

No credentials live in this repository. Clinic data is stored in `data/clinic.json`, created on first run from seed data and ignored by git.

## How a call works
1. Twilio posts to `/voice`; the server replies with TwiML that listens for speech.
2. Each utterance goes to the dialog engine (`server/engine.ts`): intent, slots, then an answer.
3. Every calendar change waits for an explicit "yes" from the caller.
4. After two misunderstood turns, the call transfers to a human.

## Project layout
- `server/` Express server, dialog engine, store, Twilio endpoints
- `web/` React console: Overview, Call simulator, Live calls, Appointments, Messages, Clinic & FAQ
- `smoke.ts` scripted conversation checks

## Assets and licenses
| Asset | Source | License |
| --- | --- | --- |
| Fraunces and Inter fonts | Google Fonts | SIL OFL 1.1 |
| Lucide icons | lucide.dev | ISC |
| UI layout, colours, illustrations | Original | MIT (this repo) |

The sample clinic and patients are fictional.
