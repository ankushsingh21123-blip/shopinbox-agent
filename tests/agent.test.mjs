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

test("edits survive other approvals, rejections and redelivery", () => {
  const q = createQueue();
  const msg = {id: "a", from: "a@example.org", body: "price of milk?"};
  q.ingest(msg);
  q.edit("a", "I will check.");
  q.ingest({...msg, id:"b"});
  q.approve("b");
  q.ingest({...msg, id:"c"});
  q.reject("c");
  q.ingest({...msg});
  assert.equal(q.list()[0].draft, "I will check.");
  assert.equal(q.approve("a").draft, "I will check.");
  assert.throws(() => q.edit("a", "change"), /not pending/);
  assert.equal(q.list("approved").length, 2);
});

test("an empty edit is preserved but cannot be approved", () => {
  const q = createQueue();
  q.ingest({id:1, body:"order 1 kg dal"});
  assert.throws(() => q.approve(1, ""), /empty reply/);
  q.edit(1, "   ");
  assert.throws(() => q.approve(1), /empty reply/);
  assert.equal(q.list()[0].draft, "   ");
  assert.equal(q.audit().length, 1);
  assert.equal(q.approve(1, "Thanks!").draft, "Thanks!");
});

test("replaying IDs cannot reopen terminal messages or inflate counts", () => {
  const q = createQueue();
  const rows = [{id:"1",body:"order milk"},{id:"2",body:"price?"},{id:"3",body:"lottery winner"}];
  rows.forEach(row => q.ingest(row));
  q.approve("1");
  q.reject("2");
  rows.forEach(row => q.ingest({...row}));
  assert.deepEqual(["pending","approved","rejected","archived"].map(s => q.list(s).length), [0,1,1,1]);
  assert.equal(q.audit().length, 5);
  assert.throws(() => q.approve("3"), /not pending/);
});

test("invalid or conflicting messages cannot replace the original", () => {
  const q = createQueue();
  assert.throws(() => q.ingest({body:"hi"}), /ID required/);
  assert.throws(() => q.ingest({id:"x",body:" "}), /body required/);
  q.ingest({id:"x",body:"price?"});
  assert.throws(() => q.ingest({id:"x",body:"order now"}), /conflicting/);
  assert.equal(q.list()[0].message.body, "price?");
  assert.equal(q.audit().length, 1);
});
