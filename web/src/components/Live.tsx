import { useState } from "react";
import type { State } from "../api";
import { PhoneIncoming, ChevronDown, ChevronUp } from "lucide-react";

export default function Live({ state }: { state: State }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div>
      <div className="page-head"><h2>Call log</h2><p className="page-sub">Every call the agent answers, with the full transcript and how it ended.</p></div>
      {state.calls.length === 0 && <div className="card empty">No calls yet. Start one from the simulator, or call the Twilio number once it is live.</div>}
      <div className="list">
        {state.calls.map((c) => (
          <div key={c.id} className={"card call-row" + (!c.endedAt ? " live" : "")}>
            <button className="call-head" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <PhoneIncoming size={18} />
              <span className="call-from">{c.from}</span>
              <span className="muted">{new Date(c.startedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
              <span className={"pill " + (!c.endedAt ? "pill-saffron pulse" : "pill-teal")}>{c.endedAt ? c.outcome || "completed" : "on call"}</span>
              {open === c.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {open === c.id && (
              <div className="transcript">
                {c.turns.map((t, i) => (
                  <div key={i} className={"bubble " + (t.speaker === "caller" ? "caller" : "agent")}>{t.text}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
