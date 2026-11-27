# Jukti — Debate Sparring Partner

Jukti is a web app that helps Bangladeshi students practise debating. You pick a motion, take a side, and argue live against an AI opponent in Bangla or English. The opponent answers your last point first, then pushes back with a new argument. Every one of your turns is scored on a four-part rubric, logical fallacies are called out by name, and at the end you get a report card plus a drill mode that targets your weakest skill.

## What it does

- **Setup:** choose from 12 built-in school and college motions or write your own, pick your side (For or Against), a difficulty (School, College, University), and a language (Bangla or English).
- **Debate:** 5 rounds against the AI opponent, with a running score panel after every turn.
- **Scoring:** each user turn is scored 0–10 on Structure, Refutation, Framing and Clarity, with one feedback sentence per criterion and any detected fallacies (strawman, ad hominem, slippery slope, false dilemma, appeal to emotion, hasty generalisation, red herring, circular reasoning) explained in one line.
- **Report card:** totals out of 40, per-criterion averages, strongest and weakest criterion, and every fallacy committed.
- **Drill mode:** a 3-round rematch on a fresh motion, weighted toward your weakest criterion.
- **History:** finished debates are stored in the browser (localStorage) so progress is visible over time. No accounts, no database.

## Architecture

- **Next.js (App Router) + Tailwind CSS**, JavaScript throughout.
- **One page** (`app/page.js`) drives four views: setup, debate, report and history, held in client state.
- **One API route** (`app/api/debate/route.js`) is the only server component that talks to the AI. The browser never sees the API key.
- **AI provider:** Google Gemini (`gemini-2.0-flash`) called over its REST API with `fetch` from the server route. No SDK dependency.
- **State:** debate state lives in the browser; finished debates persist in localStorage only. Nothing is stored server-side.

## How the debate engine and scoring work

The client sends `POST /api/debate` with a `phase`:

- `phase: "open"` — the server asks Gemini for the opponent's opening argument on the opposite side. No scoring yet.
- `phase: "turn"` — the server sends the full transcript. Gemini must (1) score the user's last turn on the four criteria, (2) list fallacies from a fixed allow-list, and (3) write its next argument, answering the user's most recent point before adding a new one. The reply must be strict JSON: `{ opponentReply, scores, fallacies }`.

The opponent persona is set by the server prompt: it stays on the opposite side, never agrees to be polite, matches the difficulty level (simple words at School level, structured rebuttal and evidence framing at University level), replies in Bangla script for Bangla debates and English for English ones, and keeps each turn to roughly 150–220 words.

The server parses the model's JSON defensively. If parsing or shape validation fails, it retries once with a repair instruction. If that also fails, it falls back to a safe default (a generic opponent reply and neutral scores with an explanatory note) so the UI never breaks. If Gemini itself is unreachable, the route returns a plain-language error and the UI shows a Retry button.

In drill mode the client passes a `focusCriterion`; the server prompt then makes the opponent push that skill specifically and judge it strictly.

## Environment setup

The only configuration is one environment variable:

```
GEMINI_API_KEY=your_key_here
```

Get a key from Google AI Studio, then either copy `.env.example` to `.env.local` and fill it in (local), or set the variable in your hosting dashboard (Vercel). The app builds and runs without the key; the debate route simply returns a plain-language "not set up yet" error until the key is present.

## Run locally

```
npm install
npm run dev
```

Open http://localhost:3000. For a production check:

```
npm run build
npm start
```

## Deploy to Vercel

1. Import the repository in Vercel (or run `vercel` in the project folder).
2. Add the `GEMINI_API_KEY` environment variable in Project Settings → Environment Variables.
3. Deploy. No other configuration is needed; the framework preset is Next.js and there is no database.

## Security and governance

- The Gemini API key exists only in a server environment variable and is only ever used by the API route. It is never sent to the client.
- All inputs are validated server-side: topic capped at 200 characters, each turn capped at 2,000 characters, transcript length capped, round restricted to 1–10, and language, difficulty, side and phase restricted to fixed allow-lists.
- A simple per-IP rate limit (30 requests per 10 minutes per instance) protects the route from abuse.
- Error responses are plain-language JSON. Stack traces, keys and internal details are never exposed.
- Debate content is not logged or stored anywhere server-side. History exists only in the user's own browser.
- The app footer states plainly that debates are AI-generated practice and scores are training feedback, not examination results.

## 60-second demo script

1. On the setup screen, pick the motion "Social media does more harm than good to students", take the **For** side, College difficulty, English. Tap **Start debate**. (About 10 seconds, plus the opponent's opening.)
2. Read the opponent's opening, then type a short argument that answers their main point and adds one of your own. Tap **Send argument**. Point out the score panel updating with four scores and feedback. (About 20 seconds.)
3. Play or fast-forward to the end of round 5 and open the **Report card**: total out of 40, strongest and weakest criteria, fallacies listed. (About 15 seconds.)
4. Tap **Drill my weakest skill** to start the 3-round drill on a fresh motion, then open **History** from the report or setup screen to show the finished debate saved with its scores. (About 15 seconds.)
