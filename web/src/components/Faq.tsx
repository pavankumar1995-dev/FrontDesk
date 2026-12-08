import type { State } from "../api";
import { MapPin, Clock, PhoneForwarded, Stethoscope } from "lucide-react";

export default function Faq({ state }: { state: State }) {
  return (
    <div>
      <h2>Clinic & FAQ</h2>
      <p className="muted">What the agent knows about {state.clinic.name}. Seeded from the clinic's own site.</p>
      <div className="card clinic-card">
        <h3>{state.clinic.name}</h3>
        <p><MapPin size={15} /> {state.clinic.address}</p>
        <p><Clock size={15} /> {state.clinic.hours}</p>
        <p><PhoneForwarded size={15} /> Human line: {state.clinic.humanLine}</p>
        <div className="doc-row">
          {state.doctors.map((d) => (
            <span key={d.id} className="pill pill-teal"><Stethoscope size={13} /> {d.name} · {d.specialty} ({d.days.join(" ")})</span>
          ))}
        </div>
      </div>
      <h3 className="subhead">Knowledge base</h3>
      <div className="list">
        {state.faqs.map((f, i) => (
          <div key={i} className="card faq-row">
            <strong>{f.q}</strong>
            <span>{f.a}</span>
            <span className="muted small">Triggers on: {f.keywords.join(", ")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
