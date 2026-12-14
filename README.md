# ClearPath

ClearPath turns eviction notices, court papers, and government letters into plain language, clear next steps, and deadlines. Built for the Code for Humanity hackathon.

> ClearPath explains documents. It is not legal advice.

## Try it

- `/demo` shows a sample eviction notice explained in English and Spanish. It needs no account or API key.
- `/explain` explains your own photo, PDF, or pasted text. It needs only a Gemini API key and no account: ClearPath stores no guest document on its servers, and the browser saves an explanation only when the person chooses **Save on this device**.
- `/help` makes an interpreter request card and links to U.S. immigration legal aid, accredited representatives, and scam prevention guidance. It needs no key or account.
- Accounts (Supabase) are optional. With them configured, people can sign in, keep documents, and check off steps across devices.

## Features

- Add a phone photo, a PDF, or pasted text; Gemini reads the file
- **Notice rights check:** for unpaid-rent notices, compares the notice period with the minimum in the tenant's state (AZ, CA, FL, IL, MA, NY, OH, WA), with the statute linked. Gemini only reads facts off the notice; the legal check is tested code in `src/lib/legal/notice-rules.ts`
- **Reply letter:** drafts an editable letter to the sender (payment plan, more time, hardship, or disagreement) in the notice's language, with [placeholders] instead of invented details
- **My documents:** every saved explanation in one list, with progress and the next deadline; saved on the device without an account, or in the account when signed in
- **Settings:** your state (pre-fills the rights check), your name and contact details (filled into reply letters on the device, never sent to the AI), larger text, and auto-save; synced to the account when signed in
- **At a glance:** document type, next deadline, what to do first, and key details found word for word in the document, plus a script for calling legal aid
- 150 language choices for AI explanations, searchable by English names, native names, or common spellings
- Translated core controls in English, Spanish, Portuguese, Haitian Creole, Simplified and Traditional Chinese, Vietnamese, Arabic, Gurmukhi Punjabi, and Tagalog/Filipino
- Language choices and resources informed by [U.S. language access research](docs/language-access.md)
- Next steps in priority order, each with what happens if you miss it
- Deadlines that keep the notice's wording and never guess a date
- Every step shows the exact words from the document it is based on, and the server checks those words really appear in the document; deadline wording it cannot find is flagged so the person checks the paper
- "Within 5 days" deadlines become an estimated date once the person enters the day they got the notice (calendar or business days), clearly marked as an estimate
- Every date shows how much time is left ("tomorrow", "in 5 days") or that it has passed, in the reader's language and time zone
- Check-offs and the received date are kept with an explanation saved on the device
- Print or save the explanation as a PDF
- Download dates to your calendar with reminders when the deadline wording was found in the document
- Read explanations out loud when the browser has a matching voice
- Ask follow-up questions answered only from your document
- Links to free legal aid
- Delete a document and its file at any time

## Stack

- Next.js 16 (App Router), React 19, TypeScript (strict)
- Tailwind CSS v4 and shadcn/ui tokens
- Prisma 7 on Supabase Postgres
- Supabase Auth
- Google Gemini (`@google/genai`) for document analysis

### AI model

ClearPath uses `gemini-3.5-flash` by default and switches to `gemini-3.8-flash`
for a request when the first model is overloaded, rate limited, or times out.
On a one-page notice, 3.5-flash took 9–12 s against 49–56 s for 3.8-flash, gave
results that passed the same quote and deadline checks, and was less often
overloaded. Set `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL` to change either one.

## Getting started

1. Install dependencies (this also generates the Prisma client):

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` (from aistudio.google.com). That is enough for `/explain` and `/demo`.

   For accounts, also fill in the Supabase values, and copy the file to `.env` for the Prisma CLI.

   In Supabase, add `<your site>/auth/callback` to Auth > URL Configuration > Redirect URLs. The private `documents` storage bucket is created automatically on the first upload.

   Optional but recommended: so a sign-in link also works when it's opened in a different browser (for example, an email app on a phone), set the Supabase **Magic Link** email template's link to `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=magiclink`. The callback accepts both this link and the default one.

3. Accounts only: apply the database migrations:

   ```bash
   npm run db:deploy
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

## Deploy to Vercel

1. Commit and push the version you want to deploy, then import the repository
   into Vercel. Select the Next.js framework preset, the repository root, and
   the default install and build settings (`npm run build`). The install script
   generates the Prisma client. No custom `vercel.json` is needed.
2. For the no-account flow, add `GEMINI_API_KEY` to the deployment's environment
   variables. Leave the Supabase and database values unset if you are not using
   accounts; do not copy the placeholder values from `.env.example`.
3. For accounts, also set `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and
   `NEXT_PUBLIC_SITE_URL` (your live HTTPS URL). Set the Supabase Auth Site URL
   to that same URL and add `<your live URL>/auth/callback` to its Redirect URLs.
   Apply `npm run db:deploy` against the intended database with `DIRECT_URL`
   configured before using the account flow. Migrations are not run by builds.
4. Deploy, then check `/demo` and explain a document at `/explain`. If accounts
   are enabled, check sign-in, upload, task completion, and deletion too.
   Redeploy after changing environment variables.

Uploads are capped at 4 MB and checked in the browser before sending, leaving
room for form fields under Vercel Functions' [4.5 MB request limit](https://vercel.com/docs/functions/limitations#request-body-size).
Large photos are resized automatically; split large PDFs or paste their text.
The document routes allow up to 300 seconds and the question routes 120 seconds,
including one try on the fallback model.

The guest AI rate limiter is best-effort and per server instance, so its counters
are not shared across Vercel instances and reset when an instance restarts. For
a shared request quota, use a persistent limiter or Vercel Firewall rate limits.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run typecheck` | Type-check without emitting |
| `npm run lint` | ESLint |
| `npm test` | Unit tests. Set `TEST_DATABASE_URL` to a throwaway Postgres (e.g. from `npx prisma dev`) to also run the database tests |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply pending migrations |
| `npm run db:studio` | Open Prisma Studio |

## Privacy and tenant isolation

Users must never see each other's documents. This is enforced in three layers:

1. **Data layer.** All queries go through `src/lib/data/`, where every function takes the signed-in user's id and filters on it. Someone else's record is reported as "not found".
2. **Lint rule.** ESLint blocks importing the raw Prisma client outside `src/lib/`.
3. **Database.** Action items reference their document by `(documentId, userId)`, so Postgres rejects a row whose owner differs from its document's owner. Row Level Security is enabled with no policies, which closes Supabase's public Data API to these tables.
