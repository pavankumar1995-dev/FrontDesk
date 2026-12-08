export interface Doctor { id: string; name: string; specialty: string; days: string[]; }
export interface Appointment { id: string; patientName: string; phone: string; date: string; time: string; doctorId: string; reason: string; status: string; createdAt: string; }
export interface ClinicMessage { id: string; from: string; phone: string; text: string; takenAt: string; status: string; }
export interface CallTurn { speaker: "caller" | "agent"; text: string; at: string; }
export interface CallRecord { id: string; startedAt: string; endedAt?: string; from: string; outcome?: string; turns: CallTurn[]; }
export interface Faq { q: string; keywords: string[]; a: string; }
export interface State {
  clinic: { name: string; address: string; phone: string; hours: string; humanLine: string };
  doctors: Doctor[]; faqs: Faq[]; appointments: Appointment[]; messages: ClinicMessage[]; calls: CallRecord[]; llm: boolean;
}

export async function getState(): Promise<State> {
  return (await fetch("/api/state")).json();
}
export async function simStart(): Promise<{ callId: string; reply: string }> {
  return (await fetch("/api/sim/start", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).json();
}
export async function simTurn(callId: string, text: string): Promise<{ reply: string; endCall: boolean }> {
  return (await fetch("/api/sim/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ callId, text }) })).json();
}
export async function markRead(id: string): Promise<void> {
  await fetch(`/api/messages/${id}/read`, { method: "POST" });
}
