// ShopInbox Agent core — built fresh during Syntax Hacks 2026 (from 15 Dec 2026).
// Pure, testable logic. No message is ever sent without human approval.
export const CATEGORIES = ["order", "enquiry", "complaint", "spam"];

const RULES = [
  { category: "spam", words: ["lottery", "winner", "crypto giveaway", "click here to claim", "free iphone", "otp share"] },
  { category: "complaint", words: ["damaged", "wrong item", "refund", "not delivered", "stale", "complaint", "kharab"] },
  { category: "order", words: ["order", "deliver", "bhej do", "chahiye", "kg", "packet", "dozen", "add to", "book"] },
  { category: "enquiry", words: ["price", "rate", "available", "timing", "open", "kitna", "hai kya", "stock"] },
];

export function classify(text = "") {
  const t = String(text).toLowerCase();
  let best = { category: "enquiry", score: 0, hits: [] };
  for (const rule of RULES) {
    const hits = rule.words.filter((w) => t.includes(w));
    if (hits.length > best.score) best = { category: rule.category, score: hits.length, hits };
  }
  const confidence = best.score === 0 ? 0.4 : Math.min(0.55 + best.score * 0.15, 0.97);
  return { category: best.category, confidence: Number(confidence.toFixed(2)), signals: best.hits };
}

export function extractItems(text = "") {
  const items = [];
  const re = /(\d+(?:\.\d+)?)\s*(kg|g|litre|liter|l|packet|packets|dozen|pcs?|bottles?)\s+(?:of\s+)?([a-zA-Z][a-zA-Z ]{1,30})/gi;
  let m;
  while ((m = re.exec(text)) !== null) items.push({ qty: m[1], unit: m[2].toLowerCase(), item: m[3].trim().replace(/\s+(and|please|pls|bhej.*)$/i, "") });
  return items;
}

export function draftReply(message, shopName = "our shop") {
  const { category } = classify(message.body);
  const first = (message.from || "there").split("@")[0].split(/[._-]/)[0];
  const name = first.charAt(0).toUpperCase() + first.slice(1);
  if (category === "spam") return { category, draft: null, action: "archive" };
  if (category === "complaint")
    return { category, action: "reply", draft: `Hi ${name}, sorry about this — that is not the experience we want at ${shopName}. We are checking your order now and will confirm a replacement or refund shortly. Could you share your order time?` };
  if (category === "order") {
    const items = extractItems(message.body);
    const list = items.length ? items.map((i) => `${i.qty} ${i.unit} ${i.item}`).join(", ") : "your items";
    return { category, action: "reply", draft: `Hi ${name}, thanks for your order at ${shopName}: ${list}. We are confirming stock and the total now, and will message you before dispatch. Please share your delivery address if it has changed.` };
  }
  return { category, action: "reply", draft: `Hi ${name}, thanks for asking ${shopName}. We are checking availability and price for you and will confirm in a few minutes during shop hours.` };
}

// Agentboxd-ready adapter: normalises an inbound-email webhook payload into our
// message shape. Live sending stays behind the approval queue + his API key.
export function fromAgentboxdWebhook(payload = {}) {
  const d = payload.data || payload;
  return {
    id: String(d.id || d.message_id || cryptoRandomId()),
    from: d.from?.address || d.from || d.sender || "unknown",
    subject: d.subject || "(no subject)",
    body: d.text || d.body || d.snippet || "",
    receivedAt: d.received_at || new Date().toISOString(),
    source: "agentboxd",
  };
}

function cryptoRandomId() {
  return "msg-" + Math.random().toString(36).slice(2, 10);
}

export function createQueue() {
  const pending = new Map();
  const audit = [];
  return {
    ingest(message, shopName) {
      const result = draftReply(message, shopName);
      const entry = { id: message.id, message, ...result, status: result.action === "archive" ? "archived" : "pending" };
      if (entry.status === "pending") pending.set(entry.id, entry);
      audit.push({ at: new Date().toISOString(), event: "ingested", id: entry.id, category: entry.category });
      return entry;
    },
    approve(id, editedDraft) {
      const entry = pending.get(id);
      if (!entry) throw new Error("not pending: " + id);
      pending.delete(id);
      entry.status = "approved";
      if (editedDraft) entry.draft = editedDraft;
      audit.push({ at: new Date().toISOString(), event: "approved", id });
      return entry; // caller sends via Agentboxd only after this returns
    },
    reject(id) {
      const entry = pending.get(id);
      if (!entry) throw new Error("not pending: " + id);
      pending.delete(id);
      entry.status = "rejected";
      audit.push({ at: new Date().toISOString(), event: "rejected", id });
      return entry;
    },
    list: () => [...pending.values()],
    audit: () => [...audit],
  };
}
