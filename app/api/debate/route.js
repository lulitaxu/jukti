import { NextResponse } from "next/server";
import {
  CRITERIA,
  DIFFICULTIES,
  FALLACIES,
  LANGUAGES,
  MAX_TOPIC_CHARS,
  MAX_TURN_CHARS,
  SIDES
} from "../../../lib/topics";

const MODEL = "gemini-2.0-flash";
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_TRANSCRIPT_ITEMS = 25;
const MAX_HITS = 10000;
const DEFAULT_DAILY_PROVIDER_CAP = 500;

const hits = new Map();

function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  return fwd.split(",").pop().trim() || request.headers.get("x-real-ip") || "unknown";
}

function cleanupHits(now) {
  if (hits.size <= MAX_HITS) return;
  for (const [k, v] of hits) {
    if (now > v.resetAt) hits.delete(k);
  }
  if (hits.size > MAX_HITS) {
    const byAge = [...hits.entries()].sort((a, b) => a[1].resetAt - b[1].resetAt);
    for (const [k] of byAge) {
      if (hits.size <= MAX_HITS) break;
      hits.delete(k);
    }
  }
}

function rateLimited(ip) {
  const now = Date.now();
  cleanupHits(now);
  const entry = hits.get(ip);
  if (!entry || now > entry.resetAt) {
    hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

let budgetDay = "";
let budgetCount = 0;

function consumeProviderBudget() {
  const cap = Number(process.env.JUKTI_DAILY_PROVIDER_CAP) || DEFAULT_DAILY_PROVIDER_CAP;
  const today = new Date().toISOString().slice(0, 10);
  if (today !== budgetDay) {
    budgetDay = today;
    budgetCount = 0;
  }
  budgetCount += 1;
  return budgetCount <= cap;
}

function fail(status, en, bn, language) {
  return NextResponse.json(
    { error: language === "bn" ? bn : en },
    { status }
  );
}

function isStringWithin(value, max) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function validate(body) {
  if (!body || typeof body !== "object") return null;
  const { phase, topic, side, difficulty, language, round, transcript, focusCriterion } = body;
  if (phase !== "open" && phase !== "turn") return null;
  if (!isStringWithin(topic, MAX_TOPIC_CHARS)) return null;
  if (!SIDES.includes(side)) return null;
  if (!DIFFICULTIES.includes(difficulty)) return null;
  if (!LANGUAGES.includes(language)) return null;
  if (!Number.isInteger(round) || round < 1 || round > 10) return null;
  if (!Array.isArray(transcript) || transcript.length > MAX_TRANSCRIPT_ITEMS) return null;
  for (const item of transcript) {
    if (!item || (item.speaker !== "user" && item.speaker !== "opponent")) return null;
    if (!isStringWithin(item.text, MAX_TURN_CHARS)) return null;
  }
  if (phase === "turn") {
    const last = transcript[transcript.length - 1];
    if (!last || last.speaker !== "user") return null;
  }
  const criterionKeys = CRITERIA.map((c) => c.key);
  const focus = criterionKeys.includes(focusCriterion) ? focusCriterion : null;
  return {
    phase,
    topic: topic.trim(),
    side,
    difficulty,
    language,
    round,
    transcript,
    focusCriterion: focus
  };
}

function difficultyGuide(difficulty) {
  if (difficulty === "school") {
    return "Use simple words, short sentences and one clear argument at a time. Avoid jargon.";
  }
  if (difficulty === "college") {
    return "Use clear structured arguments with everyday examples and direct rebuttal.";
  }
  return "Use structured rebuttal, evidence framing, definitions and weighing of impacts, like a university debater.";
}

function buildPrompt(input, repair) {
  const opponentSide = input.side === "for" ? "AGAINST" : "FOR";
  const userSide = input.side === "for" ? "FOR" : "AGAINST";
  const langRule =
    input.language === "bn"
      ? "Write everything (opponentReply, feedback, fallacy explanations) in Bangla script."
      : "Write everything (opponentReply, feedback, fallacy explanations) in English.";
  const history = input.transcript
    .map((t) => `${t.speaker === "user" ? "USER" : "OPPONENT"}: ${t.text}`)
    .join("\n");
  const focusRule = input.focusCriterion
    ? `This is a drill. Focus especially on the user's ${input.focusCriterion}: make strong, specific claims the user must answer directly on that skill, and judge that criterion strictly.`
    : "";

  if (input.phase === "open") {
    return `You are a debate opponent in a practice debate for a student.
Motion: "${input.topic}"
You argue ${opponentSide} the motion. The user argues ${userSide}.
Difficulty level: ${input.difficulty}. ${difficultyGuide(input.difficulty)}
${langRule}
${focusRule}
Give your opening argument now: 150 to 220 words, one strong case, no greeting, no meta commentary.
Return ONLY valid JSON with this exact shape:
{"opponentReply": "your opening argument", "scores": null, "fallacies": []}
${repair ? "Your previous reply was not valid JSON. Return only the JSON object, nothing else." : ""}`;
  }

  return `You are a debate opponent in a practice debate for a student, and also the scoring judge.
Motion: "${input.topic}"
You argue ${opponentSide} the motion. The user argues ${userSide}.
Difficulty level: ${input.difficulty}. ${difficultyGuide(input.difficulty)}
${langRule}
${focusRule}
Transcript so far:
${history}

Tasks:
1. Score the user's LAST turn (the final USER entry) on four criteria, each 0 to 10:
   - structure: clear claim, reasoning, conclusion
   - refutation: did it actually answer your previous point
   - framing: does it control how the topic is defined
   - clarity: language quality and readability
   Give one short feedback sentence per criterion.
2. List any logical fallacies in the user's last turn. Only use these names: ${FALLACIES.join(", ")}. Give a one-line explanation for each. If none, return an empty array.
3. Write your next argument: FIRST answer the user's most recent point directly, then add one new argument. Stay firmly ${opponentSide} the motion. Never agree with the user to be polite. Never break character. 150 to 220 words.

Return ONLY valid JSON with this exact shape:
{"opponentReply": "your next argument", "scores": {"structure": {"score": 0, "feedback": "..."}, "refutation": {"score": 0, "feedback": "..."}, "framing": {"score": 0, "feedback": "..."}, "clarity": {"score": 0, "feedback": "..."}}, "fallacies": [{"name": "strawman", "explanation": "..."}]}
${repair ? "Your previous reply was not valid JSON. Return only the JSON object, nothing else." : ""}`;
}

function extractJson(text) {
  if (typeof text !== "string") return null;
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function clampScore(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 5;
  return Math.max(0, Math.min(10, Math.round(n)));
}

function normalise(parsed, input) {
  if (!parsed || typeof parsed.opponentReply !== "string" || parsed.opponentReply.trim().length === 0) {
    return null;
  }
  const reply = parsed.opponentReply.trim().slice(0, 4000);
  if (input.phase === "open") {
    return { opponentReply: reply, scores: null, fallacies: [] };
  }
  if (!parsed.scores || typeof parsed.scores !== "object") return null;
  const scores = {};
  for (const { key } of CRITERIA) {
    const entry = parsed.scores[key];
    if (!entry || typeof entry !== "object") return null;
    scores[key] = {
      score: clampScore(entry.score),
      feedback: typeof entry.feedback === "string" ? entry.feedback.trim().slice(0, 300) : ""
    };
  }
  const fallacies = [];
  if (Array.isArray(parsed.fallacies)) {
    for (const f of parsed.fallacies.slice(0, 5)) {
      if (!f || typeof f.name !== "string") continue;
      const match = FALLACIES.find((name) => name === f.name.trim().toLowerCase());
      if (!match) continue;
      fallacies.push({
        name: match,
        explanation: typeof f.explanation === "string" ? f.explanation.trim().slice(0, 300) : ""
      });
    }
  }
  return { opponentReply: reply, scores, fallacies };
}

function fallbackResult(input) {
  const reply =
    input.language === "bn"
      ? "আপনার বক্তব্যের জবাবে বলি, এই যুক্তি বিষয়টির মূল প্রশ্নটিকে এড়িয়ে যায়। বিপক্ষের অবস্থান এখনও শক্ত, কারণ প্রমাণ ও বাস্তব অভিজ্ঞতা আমাদের পক্ষেই কথা বলে। আপনার পরের যুক্তি শুনতে চাই।"
      : "That argument avoids the central question in this motion. The case against it still stands, because the evidence and real-world experience point the other way. I will answer your next point directly, so make it specific.";
  if (input.phase === "open") {
    return { opponentReply: reply, scores: null, fallacies: [] };
  }
  const feedback =
    input.language === "bn"
      ? "স্কোরিং এই রাউন্ডে অস্থায়ীভাবে অনুপলব্ধ ছিল, তাই একটি মাঝারি স্কোর দেওয়া হয়েছে।"
      : "Scoring was temporarily unavailable this round, so a neutral score was recorded.";
  const scores = {};
  for (const { key } of CRITERIA) {
    scores[key] = { score: 5, feedback };
  }
  return { opponentReply: reply, scores, fallacies: [] };
}

async function callGemini(apiKey, prompt) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1200,
            responseMimeType: "application/json"
          }
        })
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) return null;
    return parts.map((p) => p.text || "").join("");
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "That request could not be read. Please try again.", "অনুরোধটি পড়া যায়নি। আবার চেষ্টা করুন।", "en");
  }

  const language = body && body.language === "bn" ? "bn" : "en";

  const ip = clientIp(request);
  if (rateLimited(ip)) {
    return fail(
      429,
      "Too many requests. Please wait a few minutes and try again.",
      "অনেক বেশি অনুরোধ পাঠানো হয়েছে। কয়েক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
      language
    );
  }

  const input = validate(body);
  if (!input) {
    return fail(
      400,
      "Some debate details were missing or invalid. Please check your setup and try again.",
      "বিতর্কের কিছু তথ্য অনুপস্থিত বা ভুল ছিল। সেটআপ যাচাই করে আবার চেষ্টা করুন।",
      language
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fail(
      503,
      "The AI opponent is not set up yet. The debate service needs its API key before it can run.",
      "এআই প্রতিপক্ষ এখনও সেটআপ হয়নি। সার্ভিসটি চালাতে API key প্রয়োজন।",
      input.language
    );
  }

  if (!consumeProviderBudget()) {
    return fail(
      503,
      "The AI opponent has reached its daily limit. Please try again tomorrow.",
      "এআই প্রতিপক্ষ আজকের দৈনিক সীমায় পৌঁছে গেছে। আগামীকাল আবার চেষ্টা করুন।",
      input.language
    );
  }

  let text = await callGemini(apiKey, buildPrompt(input, false));
  let result = normalise(extractJson(text), input);
  if (!result) {
    text = await callGemini(apiKey, buildPrompt(input, true));
    result = normalise(extractJson(text), input);
  }
  if (!result && text === null) {
    return fail(
      502,
      "The AI opponent could not reply just now. Please try again.",
      "এআই প্রতিপক্ষ এই মুহূর্তে উত্তর দিতে পারছে না। আবার চেষ্টা করুন।",
      input.language
    );
  }
  if (!result) {
    result = fallbackResult(input);
  }
  return NextResponse.json(result);
}
