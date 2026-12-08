// Twilio-facing endpoints: the voice webhook returns TwiML that connects the call to
// Conversation Relay, and the relay WebSocket carries caller speech as text both ways.
// No credentials in this file: TWILIO creds live in the Twilio console / env on deploy.
import type { WebSocket } from "ws";
import { newCallState, greeting, handleTurn } from "./engine.js";
import { startCall } from "./store.js";
import type { CallState } from "./types.js";

export function voiceTwiML(wsUrl: string): string {
  const greetingText = "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="${wsUrl}" welcomeGreeting="${greetingText}" interruptible="true" />
  </Connect>
</Response>`;
}

interface RelayMessage { type: string; utterance?: string; callSid?: string; from?: string; }

const sessions = new Map<string, CallState>();

export function handleRelaySocket(ws: WebSocket) {
  let state: CallState | null = null;
  ws.on("message", (buf: Buffer) => {
    let msg: RelayMessage;
    try { msg = JSON.parse(buf.toString()); } catch { return; }
    if (msg.type === "setup") {
      const call = startCall(msg.from || "unknown");
      state = newCallState(call.id);
      sessions.set(call.id, state);
      const g = greeting(state);
      state = g.state;
      sessions.set(call.id, state);
      ws.send(JSON.stringify({ type: "text", token: g.reply, last: true }));
    } else if (msg.type === "prompt" && state && typeof msg.utterance === "string") {
      const r = handleTurn(state, msg.utterance);
      state = r.state;
      sessions.set(state.callId, state);
      ws.send(JSON.stringify({ type: "text", token: r.reply, last: true }));
    }
  });
}

// ---- Plain Voice path (works on a free trial: no Conversation Relay needed) ----
// Each turn: Twilio does speech-to-text via <Gather input="speech">, we answer with <Say>.
const plain = new Map<string, CallState>();

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function gatherXml(say: string, action: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather input="speech" speechTimeout="auto" action="${action}" method="POST" language="en-IN">
    <Say voice="Polly.Aditi">${esc(say)}</Say>
  </Gather>
  <Say voice="Polly.Aditi">I did not catch that. Goodbye.</Say>
</Response>`;
}

export function plainStart(callSid: string, from: string, action: string): string {
  const call = startCall(from || "unknown");
  const g = greeting(newCallState(call.id));
  plain.set(callSid, g.state);
  return gatherXml(g.reply, action);
}

export function plainTurn(callSid: string, speech: string, action: string): string {
  const state = plain.get(callSid);
  if (!state) return `<?xml version="1.0" encoding="UTF-8"?><Response><Say>Sorry, something went wrong. Goodbye.</Say><Hangup/></Response>`;
  const r = handleTurn(state, speech || "");
  plain.set(callSid, r.state);
  if (r.endCall) {
    plain.delete(callSid);
    return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi">${esc(r.reply)}</Say>
  <Hangup/>
</Response>`;
  }
  return gatherXml(r.reply, action);
}
