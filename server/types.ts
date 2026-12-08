export interface Doctor { id: string; name: string; specialty: string; days: string[]; }
export interface Slot { date: string; time: string; doctorId: string; }
export interface Appointment {
  id: string; patientName: string; phone: string; date: string; time: string;
  doctorId: string; reason: string; status: "booked" | "cancelled" | "completed"; createdAt: string;
}
export interface ClinicMessage { id: string; from: string; phone: string; text: string; takenAt: string; status: "new" | "read"; }
export interface CallTurn { speaker: "caller" | "agent"; text: string; at: string; }
export interface CallRecord { id: string; startedAt: string; endedAt?: string; from: string; outcome?: string; turns: CallTurn[]; }
export interface Faq { q: string; keywords: string[]; a: string; }
export interface ClinicData {
  clinic: { name: string; address: string; phone: string; hours: string; humanLine: string };
  doctors: Doctor[];
  faqs: Faq[];
  appointments: Appointment[];
  messages: ClinicMessage[];
  calls: CallRecord[];
}
export interface EngineReply { reply: string; state: CallState; endCall?: boolean; }
export interface CallState {
  callId: string;
  step: string;
  data: Record<string, string>;
  offered?: Slot[];
  failCount: number;
}
