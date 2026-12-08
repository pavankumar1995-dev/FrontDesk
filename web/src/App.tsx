import { useEffect, useState } from "react";
import { getState, type State } from "./api";
import Overview from "./components/Overview";
import Simulator from "./components/Simulator";
import Live from "./components/Live";
import Appointments from "./components/Appointments";
import Messages from "./components/Messages";
import Faq from "./components/Faq";
import { Phone, LayoutDashboard, Radio, CalendarDays, Inbox, HelpCircle } from "lucide-react";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "simulator", label: "Call simulator", icon: Phone },
  { id: "live", label: "Live calls", icon: Radio },
  { id: "appointments", label: "Appointments", icon: CalendarDays },
  { id: "messages", label: "Messages", icon: Inbox },
  { id: "faq", label: "Clinic & FAQ", icon: HelpCircle },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function App() {
  const [tab, setTab] = useState<TabId>("overview");
  const [state, setState] = useState<State | null>(null);

  const refresh = () => getState().then(setState).catch(() => {});
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, []);

  const unread = state?.messages.filter((m) => m.status === "new").length || 0;
  const liveCalls = state?.calls.filter((c) => !c.endedAt).length || 0;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Phone size={18} strokeWidth={2.4} /></span>
          <span className="brand-name">FrontDesk</span>
          <span className="brand-sub">for {state?.clinic.name || "Sunrise Clinic"}</span>
        </div>
        <div className="topbar-right">
          <span className={"pill" + (state?.llm ? " pill-teal" : "")}>{state?.llm ? "LLM assist on" : "Deterministic mode"}</span>
          {liveCalls > 0 && <span className="pill pill-saffron pulse">{liveCalls} on call</span>}
        </div>
      </header>
      <div className="app-body">
        <nav className="side">
          {tabs.map((t) => (
            <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
              <t.icon size={18} /> {t.label}
              {t.id === "messages" && unread > 0 && <span className="count">{unread}</span>}
            </button>
          ))}
        </nav>
        <main className="app-main">
          {tab === "overview" && state && <Overview state={state} />}
          {tab === "simulator" && <Simulator onChange={refresh} />}
          {tab === "live" && state && <Live state={state} />}
          {tab === "appointments" && state && <Appointments state={state} />}
          {tab === "messages" && state && <Messages state={state} onChange={refresh} />}
          {tab === "faq" && state && <Faq state={state} />}
        </main>
      </div>
      <footer className="foot">FrontDesk - an AI receptionist for small clinics, built on Twilio Voice.</footer>
    </div>
  );
}
