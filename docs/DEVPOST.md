# ClearPath — Devpost submission draft

Live: https://clrpath.vercel.app · Code: https://github.com/aShah2025/clearpath

## Tagline

Snap a photo of an eviction notice. ClearPath tells you what it means, whether it follows your state's law, and writes your reply — in your language, free, no account.

## Inspiration

Millions of eviction cases are filed in the US every year, and most tenants face them without a lawyer. The notices that start these cases are dense legal text with short, unforgiving deadlines. People who read English as a second language, work long shifts, or only have a phone are the most likely to miss a deadline they never understood — and some of those notices aren't even legally valid.

## What it does

1. **Explains the document in plain words.** Upload a photo, PDF or pasted text. ClearPath returns a 3-sentence summary at a 6th-grade reading level, an "At a glance" card (document type, next deadline with a countdown, what to do first) and step-by-step actions — in about 150 languages, with read-aloud.
2. **Checks the notice against state law.** For unpaid-rent notices, ClearPath compares the notice period with the minimum required in the tenant's state (8 states so far, each rule linked to its statute). If a California notice counts weekends, or a New York notice gives 3 days instead of 14, the tenant sees it — and is told to bring it to legal aid.
3. **Writes the reply.** One tap drafts an editable letter to the landlord or agency — ask for a payment plan, more time, explain a hardship, or dispute the claim — in the notice's own language, with [placeholders] instead of invented details.
4. **Remembers you — privately.** "My documents" keeps every explanation with its progress and next deadline. Settings store your state and your details for letters, which are filled in on your phone and never sent to the AI. No account needed; sign in to keep it all on every device.
5. **Connects to real help.** A call script for legal aid, links to free legal help, a calendar file for every deadline, and an interpreter request card.

## How we built it

- **Next.js 16 (App Router) + React 19 + Tailwind v4**, deployed on Vercel.
- **Google Gemini** with strict JSON-schema output for the analysis; Zod re-validates and repairs every response.
- **Postgres via Prisma + Supabase Auth** for optional accounts, with every query scoped to the signed-in user.
- **No-account mode** stores nothing on the server: the explanation lives only in the browser.

## What makes it trustworthy (the part we're proudest of)

- **The AI never decides legality.** Gemini only reads facts off the notice (kind, state, days given). The legal check is plain, unit-tested code over a table of statutes, each with a citation and source link.
- **Quotes are verified.** Every key detail and step is matched word for word against the original document; anything the AI reworded or invented is dropped.
- **Deadlines aren't guessed.** "Within 5 days of service" becomes an estimated date only after the user enters the day they received the notice.
- **Prompt-injection resistant.** Document text is fenced and treated as untrusted content.

## Challenges

- OCR text from phone photos is messy; we made validation repair rather than reject results so a tenant never loses a correct explanation over formatting.
- Legal accuracy: we limited the state checker to rules we could cite directly, and show the date the rules were checked.

## Accomplishments

- Works end to end on a phone in under a minute, with no sign-up.
- 114 automated tests, including tenant-isolation tests for documents and settings.

## What's next

- More states and notice types (lease violations, no-cause terminations, court summons).
- Partner with a legal aid organization to review the rules table and the letter templates.
- SMS access for people without data plans.

---

# Demo video script (≤ 3:00)

**0:00–0:20 — The problem.** On screen: a real-looking eviction notice. Voice: "Every year millions of families get a notice like this. Most have no lawyer, and many can't read legal English. Miss the deadline, and you can lose your home."

**0:20–0:45 — Upload.** Phone view of clrpath.vercel.app. Tap *Explain a document* → *Take a photo* (or *Try a sample notice*). Show the progress steps.

**0:45–1:15 — Understand.** The At a glance card: document type, the countdown to the deadline, "Do this first", the verified key details. Switch the language to Spanish; tap *Read aloud*.

**1:15–1:50 — Is it legal?** Scroll to *Is this notice done right?* Pick **New York**. The card turns red: "This notice gives you 5 days. New York law says … at least 14 days." Point at the statute link. Voice: "The AI doesn't decide this — it's tested code over the actual statutes."

**1:50–2:20 — Reply.** *Write a reply letter* → *Ask for a payment plan* → type "I can pay $400 on the 15th" → the letter appears, editable, with [Your name] placeholders. Tap *Download*.

**2:20–2:40 — Get help.** Show the call script and legal aid links. Mention: no account, nothing stored, 150 languages.

**2:40–3:00 — Close.** "ClearPath turns a scary letter into a clear path: what it means, whether it's legal, and what to say back. Free, for everyone."

Tips: record on the live site, not localhost; use a phone-sized window; keep the cursor slow; add captions.
