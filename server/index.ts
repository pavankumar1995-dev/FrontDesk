import express from "express";
import http from "node:http";
import path from "node:path";
import { WebSocketServer } from "ws";
import { load, save, startCall } from "./store.js";
import { newCallState, greeting, handleTurn } from "./engine.js";
import { voiceTwiML, handleRelaySocket, plainStart, plainTurn } from "./twilio.js";
import { llmEnabled } from "./llm.js";
import type { CallState } from "./types.js";

const PORT = Number(process.env.PORT || 8787);
const PUBLIC_URL = process.env.PUBLIC_URL || `http://127.0.0.1:${PORT}`;

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ---- Twilio voice webhook ----
// VOICE_MODE=relay switches to Conversation Relay (needs an upgraded Twilio account).
// The default plain mode uses Gather + Say and works on a free trial account.
const RELAY = process.env.VOICE_MODE === "relay";
app.post("/voice", (req, res) => {
  if (!RELAY) return res.type("text/xml").send(plainStart(String(req.body?.CallSid || "x"), String(req.body?.From || ""), `${PUBLIC_URL}/voice/turn`));
  res.type("text/xml").send(voiceTwiML(`${PUBLIC_URL.replace(/^http/, "ws")}/relay`));
});

app.post("/voice/turn", (req, res) => {
  res.type("text/xml").send(plainTurn(String(req.body?.CallSid || "x"), String(req.body?.SpeechResult || ""), `${PUBLIC_URL}/voice/turn`));
});

// ---- Simulator + dashboard API ----
const simSessions = new Map<string, CallState>();

app.post("/api/sim/start", (req, res) => {
  const call = startCall(req.body?.from || "web simulator");
  const g = greeting(newCallState(call.id));
  simSessions.set(call.id, g.state);
  res.json({ callId: call.id, reply: g.reply });
});

app.post("/api/sim/turn", (req, res) => {
  const state = simSessions.get(String(req.body?.callId));
  const text = String(req.body?.text || "");
  if (!state || !text) return res.status(400).json({ error: "unknown callId or empty text" });
  const r = handleTurn(state, text);
  simSessions.set(state.callId, r.state);
  res.json({ reply: r.reply, endCall: Boolean(r.endCall) });
});

app.get("/api/state", (_req, res) => {
  const d = load();
  res.json({
    clinic: d.clinic,
    doctors: d.doctors,
    faqs: d.faqs,
    appointments: d.appointments.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    messages: d.messages.slice().reverse(),
    calls: d.calls.slice(-20).reverse(),
    llm: llmEnabled(),
  });
});

app.post("/api/messages/:id/read", (req, res) => {
  const d = load();
  const m = d.messages.find((x) => x.id === req.params.id);
  if (m) { m.status = "read"; save(d); }
  res.json({ ok: true });
});

// ---- static frontend ----
const dist = path.join(process.cwd(), "dist-web");
app.use(express.static(dist));
app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  if (req.url === "/relay") {
    wss.handleUpgrade(req, socket, head, (ws) => handleRelaySocket(ws));
  } else {
    socket.destroy();
  }
});

server.listen(PORT, () => console.log(`FrontDesk listening on ${PORT} (llm ${llmEnabled() ? "on" : "off"})`));
