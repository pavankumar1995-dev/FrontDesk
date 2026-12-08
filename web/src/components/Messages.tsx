import type { State } from "../api";
import { markRead } from "../api";
import { Inbox, CheckCheck } from "lucide-react";

export default function Messages({ state, onChange }: { state: State; onChange: () => void }) {
  return (
    <div>
      <div className="page-head"><h2>Messages</h2><p className="page-sub">Structured messages the agent takes when a caller asks for the clinic team.</p></div>
      {state.messages.length === 0 && <div className="card empty"><Inbox size={20} /> No messages yet.</div>}
      <div className="list">
        {state.messages.map((m) => (
          <div key={m.id} className={"card msg-row" + (m.status === "new" ? "" : " dim")}>
            <span className="avatar">{m.from.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
            <div className="appt-main">
              <strong>{m.from}{m.phone ? <span className="muted"> · {m.phone}</span> : null}</strong>
              <span>{m.text}</span>
              <span className="muted small">{new Date(m.takenAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
            </div>
            {m.status === "new" ? (
              <button className="ghost" onClick={async () => { await markRead(m.id); onChange(); }}><CheckCheck size={15} /> Mark read</button>
            ) : (
              <span className="pill pill-grey">read</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
