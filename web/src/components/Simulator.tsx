import { useEffect, useRef, useState } from "react";
import { simStart, simTurn } from "../api";
import { PhoneCall, PhoneOff, Send, Mic } from "lucide-react";

interface Bubble { speaker: "caller" | "agent"; text: string; }

const chips = ["I want to book an appointment", "What are your hours?", "Reschedule my appointment", "Can I leave a message?", "I need to speak to a person"];

export default function Simulator({ onChange }: { onChange: () => void }) {
  const [callId, setCallId] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ended, setEnded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [bubbles, busy]);

  async function start() {
    setBusy(true);
    const r = await simStart();
    setCallId(r.callId);
    setBubbles([{ speaker: "agent", text: r.reply }]);
    setEnded(false);
    setBusy(false);
  }

  async function send(text: string) {
    if (!callId || !text.trim()) return;
    setBubbles((b) => [...b, { speaker: "caller", text }]);
    setInput("");
    setBusy(true);
    const r = await simTurn(callId, text);
    setBubbles((b) => [...b, { speaker: "agent", text: r.reply }]);
    setBusy(false);
    if (r.endCall) { setEnded(true); setCallId(null); onChange(); }
  }

  return (
    <div className="sim-grid">
      <div className="phone">
        <div className="phone-top">
          <span className="phone-dot" />
          <span className="phone-title">{callId ? "Call in progress" : ended ? "Call ended" : "FrontDesk line"}</span>
          <span className="phone-num">+91 40 4850 2211</span>
        </div>
        <div className="phone-body" ref={scrollRef}>
          {!bubbles.length && (
            <div className="phone-idle">
              <Mic size={28} />
              <p>This simulator runs the same dialog engine that answers real calls over Twilio Voice. Start a call and speak as a patient would.</p>
            </div>
          )}
          {bubbles.map((b, i) => (
            <div key={i} className={"bubble " + b.speaker}>{b.text}</div>
          ))}
          {busy && callId && <div className="bubble agent typing"><span /><span /><span /></div>}
        </div>
        <div className="phone-input">
          {!callId ? (
            <button className="primary block" onClick={start} disabled={busy}>
              <PhoneCall size={17} /> {ended ? "Call again" : "Start a call"}
            </button>
          ) : (
            <>
              <input
                autoFocus
                placeholder="Speak as the caller..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send(input)}
              />
              <button className="primary icon-btn" onClick={() => send(input)} aria-label="Send"><Send size={17} /></button>
            </>
          )}
          {ended && <div className="ended-note"><PhoneOff size={15} /> Call completed - transcript saved under Live calls.</div>}
        </div>
      </div>
      <div className="card sim-side">
        <h3>Try saying</h3>
        {!callId && !ended && <p className="muted small">Start a call to try these.</p>}
        <div className="chip-col">
          {chips.map((c) => (
            <button key={c} className="chip chip-lg" disabled={!callId} onClick={() => send(c)}>{c}</button>
          ))}
        </div>
        <h3>What is happening</h3>
        <ul className="how-list">
          <li>Caller speech arrives as text from Twilio speech recognition (or this simulator).</li>
          <li>The dialog engine classifies intent and walks a safe, scripted flow.</li>
          <li>Every calendar write waits for an explicit "yes" from the caller.</li>
          <li>After two misunderstood turns, the call transfers to a human.</li>
        </ul>
      </div>
    </div>
  );
}
