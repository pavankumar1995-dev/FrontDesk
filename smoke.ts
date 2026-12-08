import { newCallState, greeting, handleTurn } from "./server/engine.js";
import { startCall, load } from "./server/store.js";
const call = startCall("smoke-test");
const g = greeting(newCallState(call.id));
let st = g.state;
console.log("AGENT:", g.reply);
const turns = ["I want to book an appointment", "this is Ravi", "tomorrow", "the first one", "yes please", "no that's all"];
for (const t of turns) {
  const r = handleTurn(st, t);
  st = r.state;
  console.log("CALLER:", t, "\nAGENT:", r.reply, r.endCall ? "[END]" : "");
}
console.log("LAST APPT:", JSON.stringify(load().appointments.slice(-1)));
// reschedule flow
const call2 = startCall("smoke-test-2");
const g2 = greeting(newCallState(call2.id));
let st2 = g2.state;
for (const t of ["I need to reschedule", "Lakshmi", "the second one", "yes"]) {
  const r = handleTurn(st2, t); st2 = r.state;
  console.log("CALLER:", t, "\nAGENT:", r.reply);
}
// faq + cancel flows
const call3 = startCall("smoke-test-3");
let st3 = greeting(newCallState(call3.id)).state;
for (const t of ["what are your hours", "no thanks"]) {
  const r = handleTurn(st3, t); st3 = r.state;
  console.log("CALLER:", t, "\nAGENT:", r.reply, r.endCall ? "[END]" : "");
}
const call4 = startCall("smoke-test-4");
let st4 = greeting(newCallState(call4.id)).state;
for (const t of ["cancel my appointment", "Suresh", "yes"]) {
  const r = handleTurn(st4, t); st4 = r.state;
  console.log("CALLER:", t, "\nAGENT:", r.reply);
}
