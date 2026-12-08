// FrontDesk dialog engine: a deterministic state machine owns every calendar write.
// The LLM adapter (llm.ts) may suggest intents or phrasing, but booking, rescheduling
// and cancellation only happen here, always behind an explicit caller confirmation.
import { load, save, addAppointment, addMessage, appendTurn, endCall, isSlotTaken } from "./store.js";
import type { CallState, EngineReply, Slot } from "./types.js";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
const DAY_START = 9, DAY_END = 17; // 9:00-16:30 starts, 30 min slots

export function newCallState(callId: string): CallState {
  return { callId, step: "start", data: {}, failCount: 0 };
}

export function greeting(state: CallState): EngineReply {
  const c = load().clinic;
  const reply = `Hello, this is FrontDesk for ${c.name}. I can book, reschedule or cancel an appointment, answer questions about the clinic, or take a message. How can I help you today?`;
  return { reply, state: { ...state, step: "intent" } };
}

// ---------- helpers ----------

function fmt(d: Date): string { return d.toISOString().slice(0, 10); }
function nice(slot: Slot): string {
  const d = new Date(slot.date + "T12:00:00");
  const day = d.toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" });
  const [h, m] = slot.time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${day} at ${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function parseDate(text: string, from = new Date()): string | null {
  const t = text.toLowerCase();
  const d = new Date(from);
  if (/\btoday\b/.test(t)) return fmt(d);
  if (/\btomorrow\b/.test(t)) { d.setDate(d.getDate() + 1); return fmt(d); }
  for (let i = 0; i < 7; i++) {
    const name = DAYS[i].toLowerCase();
    if (t.includes(name)) {
      const delta = ((i - d.getDay()) + 7) % 7 || (t.includes("next") ? 7 : 7);
      d.setDate(d.getDate() + (delta === 0 ? 7 : delta));
      return fmt(d);
    }
  }
  const m = t.match(/(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s+)?([a-z]+)/);
  if (m && MONTHS.includes(m[2])) {
    const dt = new Date(d.getFullYear(), MONTHS.indexOf(m[2]), parseInt(m[1]));
    if (dt < d) dt.setFullYear(dt.getFullYear() + 1);
    return fmt(dt);
  }
  return null;
}

function slotsFor(date: string, doctorId: string): Slot[] {
  const day = DAYS[new Date(date + "T12:00:00").getDay()];
  const doc = load().doctors.find((x) => x.id === doctorId) || load().doctors[0];
  if (!doc.days.includes(day)) return [];
  const out: Slot[] = [];
  for (let h = DAY_START; h < DAY_END; h++) {
    for (const m of [0, 30]) {
      const time = `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
      if (!isSlotTaken(date, time)) out.push({ date, time, doctorId: doc.id });
    }
  }
  return out;
}

function nextSlots(from = new Date(), n = 3, doctorId?: string): Slot[] {
  const docId = doctorId || load().doctors[0].id;
  const out: Slot[] = [];
  const d = new Date(from);
  for (let i = 0; i < 21 && out.length < n; i++) {
    const dd = new Date(d); dd.setDate(d.getDate() + i);
    const todays = slotsFor(fmt(dd), docId);
    if (i === 0) {
      const nowM = d.getHours() * 60 + d.getMinutes() + 60; // at least an hour ahead
      todays.splice(0, todays.findIndex((s) => { const [h, m] = s.time.split(":").map(Number); return h * 60 + m > nowM; }) === -1 ? todays.length : todays.findIndex((s) => { const [h, m] = s.time.split(":").map(Number); return h * 60 + m > nowM; }));
    }
    out.push(...todays.slice(0, n - out.length));
  }
  return out;
}

function classify(text: string): string {
  const t = text.toLowerCase();
  if (/\b(cancel|called off|can't make|cannot make)/.test(t)) return "cancel";
  if (/\b(reschedule|move|change (my |the )?(appointment|time|date)|postpone|bring forward)/.test(t)) return "reschedule";
  if (/\b(book|appointment|see (a |the )?doctor|schedule|visit|consult)/.test(t)) return "book";
  if (/\b(human|person|receptionist|someone real|staff|transfer|speak to)/.test(t)) return "human";
  if (/\b(message|call me back|tell (the )?doctor|leave a note)/.test(t)) return "message";
  return "faq-or-unknown";
}

function yesno(text: string): "yes" | "no" | null {
  const t = text.toLowerCase();
  if (/\b(yes|yeah|yep|sure|ok|okay|confirm|book it|go ahead|please do|correct|right)\b/.test(t)) return "yes";
  if (/\b(no|nope|don't|not yet|wait|actually)\b/.test(t)) return "no";
  return null;
}

function pickSlot(text: string, offered: Slot[]): Slot | null {
  const t = text.toLowerCase();
  if (/\b(first|1|one|earliest)\b/.test(t)) return offered[0] || null;
  if (/\b(second|2|two|middle)\b/.test(t)) return offered[1] || null;
  if (/\b(third|3|three|last)\b/.test(t)) return offered[2] || null;
  for (const s of offered) {
    const [h, m] = s.time.split(":").map(Number);
    const h12 = h % 12 === 0 ? 12 : h % 12;
    if (t.includes(`${h12}:${m.toString().padStart(2, "0")}`) || t.includes(`${h12} ${m === 0 ? "" : "30"}`.trim()) || (m === 0 && new RegExp(`\\b${h12}\\s*(a\\.?m|p\\.?m|am|pm)?\\b`).test(t))) return s;
    const day = new Date(s.date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "long" }).toLowerCase();
    if (t.includes(day)) return s;
  }
  return null;
}

function extractName(text: string): string | null {
  const m = text.match(/(?:i am|i'm|this is|my name is|name is|it's|for)\s+([a-z][a-z .']{1,40})/i);
  if (m) return m[1].trim().replace(/\.$/, "");
  const bare = text.trim();
  if (/^[a-zA-Z][a-zA-Z .']{1,40}$/.test(bare) && bare.split(/\s+/).length <= 3) return bare;
  return null;
}

// ---------- main turn handler ----------

export function handleTurn(state: CallState, raw: string): EngineReply {
  const text = raw.trim();
  const data = load();
  appendTurn(state.callId, "caller", text);
  const say = (reply: string, next: Partial<CallState> = {}, endCall = false, outcome?: string): EngineReply => {
    appendTurn(state.callId, "agent", reply);
    if (endCall) endCall_(state.callId, outcome || "completed");
    return { reply, state: { ...state, ...next }, endCall };
  };
  const stuck = (reply: string): EngineReply => {
    const fails = state.failCount + 1;
    if (fails >= 2) {
      return say(`I am sorry, I am having trouble understanding. Let me transfer you to our receptionist, one moment please.`, { step: "end", failCount: fails }, true, "transferred");
    }
    return say(reply + " Could you say that again?", { failCount: fails });
  };

  switch (state.step) {
    case "intent": {
      const intent = classify(text);
      if (intent === "book") return say("Of course. May I have the patient's name?", { step: "book_name", failCount: 0 });
      if (intent === "reschedule") return say("I can help with that. What is the name on the appointment?", { step: "rs_find", failCount: 0 });
      if (intent === "cancel") return say("No problem. What is the name on the appointment you would like to cancel?", { step: "cx_find", failCount: 0 });
      if (intent === "human") return say(`Of course, transferring you to our receptionist now. Please hold.`, { step: "end" }, true, "transferred");
      if (intent === "message") return say("Happy to take a message. Who is it for, and what would you like me to pass on?", { step: "msg_text", failCount: 0 });
      const faq = data.faqs.find((f) => f.keywords.some((k) => text.toLowerCase().includes(k)));
      if (faq) return say(`${faq.a} Is there anything else I can help you with?`, { step: "after_faq", failCount: 0 });
      return stuck("I can help you book, reschedule or cancel an appointment, answer questions about the clinic, or take a message.");
    }

    case "after_faq": {
      const yn = yesno(text);
      if (yn === "no") return say("You are welcome. Thank you for calling " + data.clinic.name + ". Goodbye!", { step: "end" }, true, "faq answered");
      const intent = classify(text);
      if (intent !== "faq-or-unknown") return handleTurn({ ...state, step: "intent", failCount: 0 }, text);
      return stuck("Was there anything else?");
    }

    case "book_name": {
      const name = extractName(text);
      if (!name) return stuck("I did not catch the name.");
      return say(`Thank you, ${name}. Which day works best for you? For example, tomorrow, or a day like Monday.`, { step: "book_date", data: { ...state.data, name }, failCount: 0 });
    }

    case "book_date": {
      const date = parseDate(text);
      if (!date) return stuck("Which day would you like?");
      const dayName = new Date(date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "long" });
      const doc = data.doctors.find((d) => d.days.includes(DAYS[new Date(date + "T12:00:00").getDay()]));
      if (!doc) {
        return say(`I am sorry, the clinic is closed on ${dayName}s. ${data.clinic.hours}. Would another day work?`, { step: "book_date", failCount: 0 });
      }
      const offered = slotsFor(date, doc.id).slice(0, 3);
      if (!offered.length) return say(`${dayName} is fully booked, I am afraid. Shall I try the next day?`, { step: "book_retry", data: { ...state.data, date }, failCount: 0 });
      const list = offered.map((s) => nice(s)).join(", or ");
      return say(`With ${doc.name}, I have ${list}. Which would you like?`, { step: "book_pick", data: { ...state.data, date, doctorId: doc.id }, offered, failCount: 0 });
    }

    case "book_retry": {
      const yn = yesno(text);
      if (yn === "no") return say("No problem. Is there anything else I can help with?", { step: "after_faq", failCount: 0 });
      const next = nextSlots(new Date((state.data.date || fmt(new Date())) + "T12:00:00"), 3, state.data.doctorId);
      if (!next.length) return say("I could not find any open slots in the next three weeks. Let me transfer you to our receptionist.", { step: "end" }, true, "transferred");
      return say(`The next openings are ${next.map(nice).join(", or ")}. Which would you like?`, { step: "book_pick", offered: next, failCount: 0 });
    }

    case "book_pick": {
      const slot = pickSlot(text, state.offered || []);
      if (!slot) return stuck(`I have ${(state.offered || []).map(nice).join(", or ")}.`);
      return say(`I have you down for ${nice(slot)} with ${docName(slot.doctorId)}. Shall I book it?`, { step: "book_confirm", data: { ...state.data, date: slot.date, time: slot.time, doctorId: slot.doctorId }, failCount: 0 });
    }

    case "book_confirm": {
      const yn = yesno(text);
      if (yn === "no") return say("No problem, nothing is booked. Would you like a different time?", { step: "book_date", failCount: 0 });
      if (yn !== "yes") return stuck("Shall I go ahead and book it?");
      if (isSlotTaken(state.data.date, state.data.time)) {
        const next = nextSlots(new Date(state.data.date + "T12:00:00"), 3, state.data.doctorId);
        return say(`I am sorry, that slot was just taken. I can offer ${next.map(nice).join(", or ")} instead. Which would you like?`, { step: "book_pick", offered: next, failCount: 0 });
      }
      addAppointment({ patientName: state.data.name, phone: state.data.phone || "", date: state.data.date, time: state.data.time, doctorId: state.data.doctorId || data.doctors[0].id, reason: state.data.reason || "Consultation" });
      return say(`Done! You are booked for ${nice({ date: state.data.date, time: state.data.time, doctorId: state.data.doctorId })} with ${docName(state.data.doctorId)} at ${data.clinic.name}. Anything else I can do for you?`, { step: "after_faq", failCount: 0 });
    }

    case "rs_find": {
      const name = extractName(text);
      if (!name) return stuck("What is the name on the appointment?");
      const appt = data.appointments.find((a) => a.status === "booked" && a.patientName.toLowerCase().includes(name.toLowerCase().split(" ")[0]));
      if (!appt) return say(`I could not find an upcoming appointment under ${name}. Would you like to book a new one instead?`, { step: "after_faq", failCount: 0 });
      const next = nextSlots(new Date(appt.date + "T12:00:00"), 3, appt.doctorId);
      return say(`I have ${appt.patientName} on ${nice({ date: appt.date, time: appt.time, doctorId: appt.doctorId })}. The next openings are ${next.map(nice).join(", or ")}. Which would you like?`, { step: "rs_confirm", data: { ...state.data, apptId: appt.id }, offered: next, failCount: 0 });
    }

    case "rs_confirm": {
      if (!state.data.newTime) {
        const slot = pickSlot(text, state.offered || []);
        if (!slot) return stuck("Which of the times I offered works for you?");
        return say(`Just to confirm: move the appointment to ${nice(slot)} with ${docName(slot.doctorId)}. Is that right?`, { step: "rs_confirm", data: { ...state.data, newDate: slot.date, newTime: slot.time, doctorId: slot.doctorId }, failCount: 0 });
      }
      const yn = yesno(text);
      if (yn === "no") return say("Alright, I have left it unchanged. Anything else?", { step: "after_faq", failCount: 0 });
      if (yn !== "yes") return stuck("Shall I move the appointment?");
      const d = load();
      const appt = d.appointments.find((a) => a.id === state.data.apptId);
      if (appt) { appt.date = state.data.newDate; appt.time = state.data.newTime; }
      save(d);
      return say(`All set, the appointment is now ${nice({ date: state.data.newDate, time: state.data.newTime, doctorId: state.data.doctorId })}. Anything else I can do?`, { step: "after_faq", failCount: 0 });
    }

    case "cx_find": {
      const name = extractName(text);
      if (!name) return stuck("What is the name on the appointment?");
      const appt = data.appointments.find((a) => a.status === "booked" && a.patientName.toLowerCase().includes(name.toLowerCase().split(" ")[0]));
      if (!appt) return say(`I could not find an upcoming appointment under ${name}.`, { step: "after_faq", failCount: 0 });
      return say(`I have ${appt.patientName} on ${nice({ date: appt.date, time: appt.time, doctorId: appt.doctorId })}. Are you sure you want to cancel it?`, { step: "cx_confirm", data: { ...state.data, apptId: appt.id }, failCount: 0 });
    }

    case "cx_confirm": {
      const yn = yesno(text);
      if (yn === "no") return say("No problem, the appointment stays as it is. Anything else?", { step: "after_faq", failCount: 0 });
      if (yn !== "yes") return stuck("Should I cancel the appointment?");
      const d = load();
      const appt = d.appointments.find((a) => a.id === state.data.apptId);
      if (appt) appt.status = "cancelled";
      save(d);
      return say(`Done, that appointment is cancelled. Anything else I can help with?`, { step: "after_faq", failCount: 0 });
    }

    case "msg_text": {
      return say(`Let me read that back: "${text}". Shall I pass this on to the clinic team?`, { step: "msg_confirm", data: { ...state.data, message: text }, failCount: 0 });
    }

    case "msg_confirm": {
      const yn = yesno(text);
      if (yn === "no") return say("Alright, I have discarded that. Anything else?", { step: "after_faq", failCount: 0 });
      if (yn !== "yes") return stuck("Shall I pass the message on?");
      addMessage({ from: state.data.name || "Caller", phone: state.data.phone || "", text: state.data.message });
      return say(`Your message is with the team at ${data.clinic.name}. Anything else?`, { step: "after_faq", failCount: 0 });
    }

    default:
      return say("Thank you for calling " + data.clinic.name + ". Goodbye!", { step: "end" }, true, "completed");
  }
}

function docName(id?: string): string {
  return (load().doctors.find((d) => d.id === id) || load().doctors[0]).name;
}

function endCall_(callId: string, outcome: string) { endCall(callId, outcome); }
