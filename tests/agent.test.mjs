import test from "node:test";
import assert from "node:assert/strict";
import { classify, extractItems, draftReply, fromAgentboxdWebhook, createQueue } from "../src/agent.js";

test("classifies orders incl Hinglish", () => {
  assert.equal(classify("2 kg atta bhej do please").category, "order");
  assert.equal(classify("milk available hai kya, price kitna?").category, "enquiry");
  assert.equal(classify("damaged packet, need refund").category, "complaint");
  assert.equal(classify("lottery winner click here to claim").category, "spam");
});
test("extracts items", () => {
  assert.deepEqual(extractItems("2 kg atta and 1 litre milk"), [
    { qty: "2", unit: "kg", item: "atta and" },
    { qty: "1", unit: "litre", item: "milk" },
  ].map(x => ({...x, item: x.item.replace(" and","")})));
});
test("spam gets no draft, archive action", () => {
  const r = draftReply({ from: "x@y.z", body: "free iphone lottery winner" });
  assert.equal(r.draft, null); assert.equal(r.action, "archive");
});
test("order draft lists items and asks confirmation", () => {
  const r = draftReply({ from: "priya@mail.com", body: "order 2 kg rice" }, "Sharma Kirana");
  assert.match(r.draft, /Priya/); assert.match(r.draft, /2 kg rice/);
});
test("agentboxd webhook normalised", () => {
  const m = fromAgentboxdWebhook({ data: { id: "1", from: { address: "a@b.c" }, subject: "Hi", text: "order milk" } });
  assert.equal(m.from, "a@b.c"); assert.equal(m.source, "agentboxd");
});
test("nothing sends without approval; audit logged", () => {
  const q = createQueue();
  const e = q.ingest({ id: "m1", from: "a@b.c", body: "order 1 kg sugar" });
  assert.equal(e.status, "pending");
  assert.equal(q.approve("m1").status, "approved");
  assert.throws(() => q.approve("m1"));
  assert.deepEqual(q.audit().map(a => a.event), ["ingested", "approved"]);
});
test("reject path", () => {
  const q = createQueue();
  q.ingest({ id: "m2", from: "a@b.c", body: "price of oil?" });
  assert.equal(q.reject("m2").status, "rejected");
  assert.equal(q.list().length, 0);
});
