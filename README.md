# ShopInbox Agent 🛒🤖

**Syntax Hacks 2026 — solo build, started 15 Dec 2026 (during the hackathon window).**

Small kirana/shop owners miss orders buried in email and messages. ShopInbox
Agent gives the shop an AI agent with its own inbox: incoming mail is
classified (**order / enquiry / complaint / spam**, including Hinglish like
"bhej do" / "kitna hai"), a polite reply is drafted, and **nothing is sent
until the owner taps Approve**. Every step lands in an audit log.

## Live demo
https://ankushsingh21123-blip.github.io/shopinbox-agent/
Sign in with any name + 4-character PIN (demo gate), click **Load sample
mail**, edit a draft, approve/reject. Sample messages are labelled demo data —
no real customers, orders, or revenue are claimed.

## How it works
- `src/agent.js` — pure, unit-tested core: `classify()`, `extractItems()`
  (qty/unit/item), `draftReply()`, approval `createQueue()` with audit log,
  and `fromAgentboxdWebhook()` which normalises an Agentboxd inbound-email
  webhook into our message shape.
- `index.html` — zero-dependency dashboard (login gate, stats, approval
  queue, audit log). Deployed free on GitHub Pages.
- `tests/agent.test.mjs` — `node --test` (7 tests).

## Tracks
- **Best Agent-Powered App (Agentboxd):** the agent owns an inbox, triages
  mail and prepares actions; live sending plugs into Agentboxd after the
  approval gate (needs the participant Agentboxd code/key — adapter ready).
- **Best Login or Security (SSOJet):** owner sign-in gate, human-approval
  before any outbound send, full audit log, spam auto-archive. Production
  path: SSOJet/Supabase Auth + server-side sessions (demo PIN is browser-only
  and clearly labelled as such).
- **Best Demo Video (CleanShot X):** script in `docs/demo-script.md`.

## Run locally
```bash
node --test          # tests
npx serve .          # or any static server
```

## Honesty / disclosures
- Built fresh during Syntax Hacks 2026; no pre-hackathon project code reused.
- AI coding assistant (Muse) used for scaffolding/code; logic reviewed and
  covered by tests. No third-party libraries at runtime.
- Classifier is transparent rules today (fast, free, explainable); an LLM
  (Gemini free tier) can replace `classify/draftReply` behind the same API.
- $0 stack: GitHub Pages hosting, no paid services.

## Roadmap (before 17 Jan 2027 deadline)
1. Wire Agentboxd inbox + send-on-approve with participant code.
2. SSOJet/Supabase real auth.
3. Hindi/Hinglish reply toggle, order-total estimation.
4. 3-minute demo video + Devpost submission (tick Agentboxd, SSOJet,
   CleanShot X tracks).

Built by Ankush Singh, CS student, Bengaluru.
