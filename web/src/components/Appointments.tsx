import type { State } from "../api";
import { Video, CheckCircle2, XCircle } from "lucide-react";

function niceDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
function niceTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

export default function Appointments({ state }: { state: State }) {
  const docName = (id: string) => state.doctors.find((d) => d.id === id)?.name || id;
  const booked = state.appointments.filter((a) => a.status === "booked");
  const past = state.appointments.filter((a) => a.status !== "booked");
  return (
    <div>
      <div className="page-head"><h2>Appointments</h2><p className="page-sub">The live clinic calendar. The agent reads and writes this during calls.</p></div>
      <div className="list">
        {booked.map((a) => (
          <div key={a.id} className="card appt-row">
            <div className="appt-when">
              <span className="appt-date">{niceDate(a.date)}</span>
              <span className="appt-time">{niceTime(a.time)}</span>
            </div>
            <span className="avatar">{a.patientName.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
            <div className="appt-main">
              <strong>{a.patientName}</strong>
              <span className="muted">{a.reason} · {docName(a.doctorId)}{a.phone ? " · " + a.phone : ""}</span>
            </div>
            <span className="pill pill-teal"><Video size={13} /> booked</span>
          </div>
        ))}
      </div>
      {past.length > 0 && (
        <>
          <h3 className="subhead">History</h3>
          <div className="list">
            {past.map((a) => (
              <div key={a.id} className="card appt-row dim">
                <div className="appt-when">
                  <span className="appt-date">{niceDate(a.date)}</span>
                  <span className="appt-time">{niceTime(a.time)}</span>
                </div>
                <span className="avatar warm">{a.patientName.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                <div className="appt-main">
                  <strong>{a.patientName}</strong>
                  <span className="muted">{a.reason} · {docName(a.doctorId)}</span>
                </div>
                <span className={"pill " + (a.status === "cancelled" ? "pill-grey" : "pill-teal")}>
                  {a.status === "cancelled" ? <XCircle size={13} /> : <CheckCircle2 size={13} />} {a.status}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
