import type { ClinicData } from "./types.js";

export function seedData(): ClinicData {
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const plus = (n: number) => { const d = new Date(today); d.setDate(d.getDate() + n); return fmt(d); };
  return {
    clinic: {
      name: "Sunrise Clinic",
      address: "14 Road No. 5, Jubilee Hills, Hyderabad",
      phone: "+91 40 4850 2211",
      hours: "Monday to Saturday, 9 AM to 5 PM",
      humanLine: process.env.HUMAN_LINE || "+91 90000 00000",
    },
    doctors: [
      { id: "rao", name: "Dr. Rao", specialty: "General medicine", days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] },
      { id: "iyer", name: "Dr. Iyer", specialty: "Pediatrics", days: ["Mon", "Wed", "Fri"] },
    ],
    faqs: [
      { q: "What are your hours?", keywords: ["hour", "open", "close", "timing", "when"], a: "We are open Monday to Saturday, 9 AM to 5 PM. We are closed on Sundays and public holidays." },
      { q: "Where is the clinic?", keywords: ["where", "address", "location", "directions", "reach"], a: "Sunrise Clinic is at 14 Road No. 5, Jubilee Hills, Hyderabad, near the Jubilee Hills check post. Parking is available behind the building." },
      { q: "How do I prepare for a fasting blood test?", keywords: ["fasting", "blood", "test", "prepare", "eat"], a: "For a fasting blood test, please do not eat or drink anything except water for 8 hours before your appointment. Morning slots are the most comfortable." },
      { q: "Do you accept insurance?", keywords: ["insurance", "cashless", "claim", "policy"], a: "Yes, we accept all major insurers for consultations and procedures. Please carry your insurance card and a photo ID." },
      { q: "Can I get a same-day appointment?", keywords: ["today", "same day", "urgent", "emergency", "now"], a: "We keep a few same-day slots every morning. Call as early as you can and I will check what is left. For emergencies, please go to the nearest hospital casualty." },
    ],
    appointments: [
      { id: "a1", patientName: "Lakshmi N.", phone: "+91 98000 11223", date: plus(1), time: "10:00", doctorId: "rao", reason: "Fever follow-up", status: "booked", createdAt: new Date(today.getTime() - 86400000).toISOString() },
      { id: "a2", patientName: "Suresh K.", phone: "+91 97000 44556", date: plus(1), time: "11:30", doctorId: "rao", reason: "Diabetes review", status: "booked", createdAt: new Date(today.getTime() - 43200000).toISOString() },
      { id: "a3", patientName: "Baby Anvi (parent: Kavya)", phone: "+91 96000 77889", date: plus(2), time: "09:30", doctorId: "iyer", reason: "Vaccination", status: "booked", createdAt: new Date(today.getTime() - 20000000).toISOString() },
    ],
    messages: [
      { id: "m1", from: "Ramesh V.", phone: "+91 95000 33221", text: "Please ask Dr. Rao about changing my father's evening medication dose.", takenAt: new Date(today.getTime() - 7200000).toISOString(), status: "new" },
    ],
    calls: [],
  };
}
