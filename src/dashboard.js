import { createQueue, classify } from "./agent.js";

const q = createQueue();
const $ = id => document.getElementById(id);
let shop = "our shop", serial = 0;
const samples = [
  {id:"s1",from:"priya@example.com",subject:"Order",body:"Order please: 2 kg atta and 1 litre milk, deliver by 7pm"},
  {id:"s2",from:"rahul@example.com",subject:"Price?",body:"Bhaiya, mustard oil price kitna hai? Available hai kya?"},
  {id:"s3",from:"meera@example.com",subject:"Damaged packet",body:"The rice packet was damaged and stale. I want a refund please."},
  {id:"s4",from:"promo@spam.example",subject:"You won",body:"Lottery winner! Click here to claim your free iPhone"},
];

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function draftCard(entry) {
  const { id, message, category } = entry;
  const card = element("article");
  const header = element("div", undefined, "row");
  header.append(element("span", category, "badge " + category), element("small", message.from));
  const signals = classify(message.body).signals;
  const explanation = signals.length ? "Matched words: " + signals.join(", ") : "No matches. Check this enquiry.";
  const label = element("label", "Draft reply (editable)");
  const input = element("textarea");
  input.id = "d-" + id;
  input.rows = 4;
  input.value = entry.draft;
  label.append(input);
  const actions = element("div", undefined, "row");
  const approve = element("button", "Approve");
  approve.dataset.approve = id;
  approve.disabled = !input.value.trim();
  const reject = element("button", "Reject", "danger");
  reject.dataset.reject = id;
  const hint = element("small", "Enter a reply to approve.");
  hint.hidden = !approve.disabled;
  input.oninput = () => {
    q.edit(id, input.value);
    approve.disabled = !input.value.trim();
    hint.hidden = !approve.disabled;
  };
  approve.onclick = () => {
    q.approve(id, input.value);
    render("Reply approved for " + message.from + ". No email sent.");
    $("queueTitle").focus();
  };
  reject.onclick = () => {
    q.reject(id);
    render("Draft rejected for " + message.from + ".");
    $("queueTitle").focus();
  };
  actions.append(approve, reject, hint);
  card.append(header, element("p", message.body), element("small", explanation),
    document.createElement("hr"), label, actions);
  return card;
}

function render(status) {
  const pending = q.list();
  const approved = q.list("approved");
  const stats = [
    ["Pending", pending.length], ["Approved", approved.length],
    ["Rejected", q.list("rejected").length], ["Spam archived", q.list("archived").length]
  ];
  $("stats").replaceChildren(...stats.map(([name, count]) => {
    const stat = element("div", undefined, "stat");
    stat.append(element("b", count), name);
    return stat;
  }));
  $("queue").replaceChildren(...pending.map(draftCard));
  if (!pending.length) $("queue").append(element("p", "No pending drafts.", "mut"));
  $("approved").replaceChildren(...approved.map(entry => {
    const result = element("article");
    result.append(element("strong", entry.message.from), element("p", entry.draft));
    return result;
  }));
  $("audit").replaceChildren(...q.audit().map(a =>
    element("li", [a.at.slice(11,19), a.event, a.id, a.category].filter(Boolean).join(" · "))));
  $("notice").textContent = status;
}

$("login").onsubmit = event => {
  event.preventDefault();
  const owner = $("owner").value.trim();
  if (!owner) {
    $("loginErr").textContent = "Enter a demo owner name.";
    return;
  }
  shop = $("shop").value.trim() || shop;
  $("pin").value = "";
  $("hello").textContent = shop + " · " + owner;
  $("login").hidden = true;
  $("app").hidden = false;
  render("Load sample mail or try a fictional message.");
  $("seed").focus();
};
$("signout").onclick = () => location.reload();
$("seed").onclick = () => {
  for (const sample of samples) q.ingest(sample, shop);
  $("seed").disabled = true;
  $("seed").textContent = "Samples loaded";
  render("Four examples loaded. Three drafts are ready and one spam message was archived.");
  $("queueTitle").focus();
};
$("simulate").onsubmit = event => {
  event.preventDefault();
  const from = $("from").value.trim();
  const body = $("body").value.trim();
  if (!from || !body) {
    $("notice").textContent = "Enter a sender and a message.";
    return;
  }
  const item = q.ingest({ id: "m" + ++serial, from, subject: "", body }, shop);
  render(item.status === "archived" ? "Spam example archived." : "Added a draft for " + from + ".");
};
