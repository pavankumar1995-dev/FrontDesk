import fs from "node:fs";
import path from "node:path";
import { seedData } from "./seed.js";
import type { ClinicData, Appointment, ClinicMessage, CallRecord } from "./types.js";

const FILE = path.join(process.cwd(), "data", "clinic.json");
let cache: ClinicData | null = null;

export function load(): ClinicData {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    cache = seedData();
    save(cache);
  }
  return cache!;
}

export function save(data?: ClinicData) {
  const d = data || cache!;
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(d, null, 2));
}

const id = (p: string) => p + Math.random().toString(36).slice(2, 9);

export function addAppointment(a: Omit<Appointment, "id" | "createdAt" | "status">): Appointment {
  const d = load();
  const appt: Appointment = { ...a, id: id("a"), status: "booked", createdAt: new Date().toISOString() };
  d.appointments.push(appt);
  save(d);
  return appt;
}

export function addMessage(m: Omit<ClinicMessage, "id" | "takenAt" | "status">): ClinicMessage {
  const d = load();
  const msg: ClinicMessage = { ...m, id: id("m"), takenAt: new Date().toISOString(), status: "new" };
  d.messages.push(msg);
  save(d);
  return msg;
}

export function startCall(from: string): CallRecord {
  const d = load();
  const call: CallRecord = { id: id("c"), startedAt: new Date().toISOString(), from, turns: [] };
  d.calls.push(call);
  save(d);
  return call;
}

export function appendTurn(callId: string, speaker: "caller" | "agent", text: string) {
  const d = load();
  const c = d.calls.find((x) => x.id === callId);
  if (c) { c.turns.push({ speaker, text, at: new Date().toISOString() }); save(d); }
}

export function endCall(callId: string, outcome: string) {
  const d = load();
  const c = d.calls.find((x) => x.id === callId);
  if (c) { c.endedAt = new Date().toISOString(); c.outcome = outcome; save(d); }
}

export function isSlotTaken(date: string, time: string): boolean {
  return load().appointments.some((a) => a.date === date && a.time === time && a.status === "booked");
}
