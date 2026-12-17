# ShopInbox Agent

[Try the inbox](https://ankushsingh21123-blip.github.io/shopinbox-agent/) · [Demo walkthrough](docs/demo-script.md)

Practice handling a small shop's inbox. Sort English and Hinglish messages, check the matching keywords, edit draft replies and keep approved text for reference. The demo runs in a browser tab. **No emails are sent.** Use fictional data only.

## Try a full review

1. Enter a made-up shop owner and demo PIN of four or more characters. This screen is for practice and provides no authentication.
2. Choose **Load sample mail**. Three messages need review. One spam example is archived.
3. Edit the price enquiry, then approve the order. Your enquiry edits stay in the queue. Try clearing a reply to see why approval is disabled.
4. Reject the complaint draft. Approve your revised enquiry and check the exact wording under **Approved replies**.
5. Open **Audit log** for the UTC sequence of arrivals and decisions. Reloading or signing out clears the session.

To try another message, enter **2 kg atta bhej do** in the simulator. The order draft should include the quantity and item. Always review extracted details and any promises about time, price or refunds before using the text elsewhere.

## How it works

- [Core](src/agent.js) uses keyword counts to suggest order, enquiry, complaint or spam. Mixed intent, negation and unusual item names can give the wrong result. There is no trained model or live mailbox.
- [Dashboard](src/dashboard.js) keeps edits in the queue as you type. Totals come from the same records as the queue. Only pending drafts can be edited or decided.
- Replaying an identical message ID with the same sender, subject and body returns the existing record. A conflicting payload for an existing ID is rejected. This protection lasts for one session and depends on a stable upstream ID. Each new simulator submission is a distinct message.
- The inbound adapter normalizes example webhook fields. A live integration would still need a server, real authentication, verified inbound events, durable storage and a delivery service. The demo PIN and in-memory audit log cannot provide those guarantees.

## Run locally

Use a current Node.js version with native ES modules and Python 3. Serve the project root so the browser can load the modules.

```sh
node --test
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local demo](http://127.0.0.1:8000/). No runtime packages or keys are needed.

For the optional browser regression test, use an environment with Python Playwright and Google Chrome installed. Run `python tests/browser.py`. The test starts a temporary local server and blocks external page requests. It checks edit retention, blank drafts, decisions, counters, sign-out and layout at 320, 390 and 1280 pixels.

## Project history

Ankush Singh started ShopInbox as a solo Syntax Hacks 2026 build on 15 December 2026. Muse assisted with the initial scaffolding and code. Codex assisted with the later queue, browser and test revisions. The [original submission plan](docs/devpost-submission.md) lists prospective integrations and event tasks. Hosting uses the repository root on GitHub Pages.
