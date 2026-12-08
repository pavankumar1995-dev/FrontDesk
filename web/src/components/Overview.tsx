import type { State } from "../api";
import { PhoneIncoming, CalendarCheck, Inbox, UserRound } from "lucide-react";

const initials = (n: string) => n.split(" ").map((w) => w[0]).slice(0, 2).join("");

export default function Overview({ state }: { state: State }) {
  const booked = state.appointments.filter((a) => a.status === "booked");
  const unread = state.messages.filter((m) => m.status === "new").length;
  const outcomes = new Map<string, number>();
  state.calls.forEach((c) => { const k = c.outcome ? c.outcome.replace(/_/g, " ") : "in progress"; outcomes.set(k, (outcomes.get(k) || 0) + 1); });
  const total = Math.max(state.calls.length, 1);
  const rows = [...outcomes.entries()].sort((a, b) => b[1] - a[1]);
  const doc = (id: string) => state.doctors.find((d) => d.id === id)?.name || "Doctor";
  const stats = [
    { icon: PhoneIncoming, n: state.calls.length, l: "calls handled", tone: "" },
    { icon: CalendarCheck, n: booked.length, l: "booked appointments", tone: "teal" },
    { icon: Inbox, n: unread, l: "messages to return", tone: "" },
  ];
  return (
    <div>
      <div className="page-head">
        <h2>Today at {state.clinic.name}</h2>
        <p className="muted">{state.clinic.hours}</p>
      </div>
      <div className="ov-stats">
        {stats.map((s) => (
          <div key={s.l} className="card ov-stat">
            <span className={"ov-icon " + s.tone}><s.icon size={18} /></span>
            <span className="ov-num">{s.n}</span>
            <span className="muted small">{s.l}</span>
          </div>
        ))}
      </div>
      <div className="ov-grid">
        <div className="card">
          <h3>Call outcomes</h3>
          {rows.length === 0 && <p className="muted">No calls yet. Try the simulator.</p>}
          <div className="ov-bars">
            {rows.map(([k, v]) => (
              <div key={k} className="ov-bar-row">
                <span className="small">{k}</span>
                <span className="ov-bar"><span style={{ width: (v / total) * 100 + "%" }} /></span>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <h3 className="ov-sub">Recent calls</h3>
          <div className="ov-list">
            {state.calls.slice(0, 3).map((c) => (
              <div key={c.id} className="ov-item">
                <span className="avatar warm"><PhoneIncoming size={15} /></span>
                <div className="ov-item-main">
                  <strong>{c.from}</strong>
                  <span className="muted small">{c.turns.length} turns · {c.outcome || "in progress"}</span>
                </div>
                <span className="ov-when small">{new Date(c.startedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>Coming up</h3>
          {booked.length === 0 && <p className="muted">Nothing booked yet.</p>}
          <div className="ov-list">
            {booked.slice(0, 4).map((a) => (
              <div key={a.id} className="ov-item">
                <span className="avatar">{initials(a.patientName)}</span>
                <div className="ov-item-main">
                  <strong>{a.patientName}</strong>
                  <span className="muted small">{doc(a.doctorId)} · {a.reason}</span>
                </div>
                <span className="ov-when small">{a.date.slice(5)} · {a.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
