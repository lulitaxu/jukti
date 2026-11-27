"use client";

import { useEffect, useState } from "react";
import SetupScreen from "../components/SetupScreen";
import DebateScreen from "../components/DebateScreen";
import ReportScreen, { summarise } from "../components/ReportScreen";
import HistoryView from "../components/HistoryView";
import { DRILL_ROUNDS, TOPICS, TOTAL_ROUNDS } from "../lib/topics";
import { STRINGS } from "../lib/strings";

const HISTORY_KEY = "jukti-history";

async function postDebate(payload) {
  const res = await fetch("/api/debate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error((data && data.error) || "The debate service did not respond. Please try again.");
  }
  return data;
}

export default function Home() {
  const [view, setView] = useState("setup");
  const [historyFrom, setHistoryFrom] = useState("setup");
  const [config, setConfig] = useState({
    language: "en",
    topicIndex: 0,
    customTopic: "",
    side: "for",
    difficulty: "college"
  });
  const [session, setSession] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [turnScores, setTurnScores] = useState([]);
  const [round, setRound] = useState(1);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const [history, setHistory] = useState([]);

  const lang = config.language;
  const ui = STRINGS[lang];

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      setHistory([]);
    }
  }, []);

  function saveHistoryRecord(record) {
    setHistory((prev) => {
      const next = [record, ...prev].slice(0, 50);
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
      }
      return next;
    });
  }

  function selectedTopic() {
    if (config.topicIndex === -1) return config.customTopic.trim();
    const t = TOPICS[config.topicIndex];
    return lang === "bn" ? t.bn : t.en;
  }

  async function requestOpening(sess) {
    setBusy(true);
    setOpening(true);
    setError("");
    try {
      const data = await postDebate({
        phase: "open",
        topic: sess.topic,
        side: config.side,
        difficulty: config.difficulty,
        language: lang,
        round: 1,
        transcript: [],
        focusCriterion: sess.focusCriterion
      });
      setTranscript([{ speaker: "opponent", text: data.opponentReply }]);
      setPending(null);
    } catch (e) {
      setError(e.message);
      setPending({ kind: "open" });
    } finally {
      setBusy(false);
      setOpening(false);
    }
  }

  function startDebate(sess) {
    setSession(sess);
    setTranscript([]);
    setTurnScores([]);
    setRound(1);
    setDraft("");
    setError("");
    setPending(null);
    setView("debate");
    requestOpening(sess);
  }

  function handleStart() {
    startDebate({
      topic: selectedTopic(),
      isDrill: false,
      focusCriterion: null,
      totalRounds: TOTAL_ROUNDS
    });
  }

  function handleDrill(weakest) {
    const current = session ? session.topic : "";
    const options = TOPICS.map((t) => (lang === "bn" ? t.bn : t.en)).filter((t) => t !== current);
    const topic = options[Math.floor(Math.random() * options.length)];
    startDebate({
      topic,
      isDrill: true,
      focusCriterion: weakest,
      totalRounds: DRILL_ROUNDS
    });
  }

  async function requestTurn(payload, forRound) {
    setBusy(true);
    setError("");
    try {
      const data = await postDebate(payload);
      setTranscript((prev) => [...prev, { speaker: "opponent", text: data.opponentReply }]);
      const nextScores = [...turnScores, { scores: data.scores, fallacies: data.fallacies || [] }];
      setTurnScores(nextScores);
      setPending(null);
      if (forRound >= session.totalRounds) {
        const s = summarise(nextScores);
        saveHistoryRecord({
          topic: session.topic,
          side: config.side,
          difficulty: config.difficulty,
          language: lang,
          isDrill: session.isDrill,
          averages: s.averages,
          total: s.total,
          weakest: s.weakest,
          strongest: s.strongest,
          date: new Date().toISOString()
        });
        setView("report");
      } else {
        setRound(forRound + 1);
      }
    } catch (e) {
      setError(e.message);
      setPending({ kind: "turn", payload, round: forRound });
    } finally {
      setBusy(false);
    }
  }

  function handleSend() {
    const text = draft.trim();
    if (!text || busy || !session) return;
    const nextTranscript = [...transcript, { speaker: "user", text }];
    setTranscript(nextTranscript);
    setDraft("");
    requestTurn(
      {
        phase: "turn",
        topic: session.topic,
        side: config.side,
        difficulty: config.difficulty,
        language: lang,
        round,
        transcript: nextTranscript,
        focusCriterion: session.focusCriterion
      },
      round
    );
  }

  function handleRetry() {
    if (!pending || busy) return;
    if (pending.kind === "open" && session) {
      requestOpening(session);
    } else if (pending.kind === "turn") {
      requestTurn(pending.payload, pending.round);
    }
  }

  function showHistory(from) {
    setHistoryFrom(from);
    setView("history");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-6">
      <header className="border-b-2 border-ink pb-4">
        <h1 className="font-display text-4xl font-black tracking-tight text-ink">
          JUKTI<span className="text-accent">.</span>
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          {lang === "bn"
            ? "বিতর্ক অনুশীলনের সঙ্গী — যুক্তি দাও, স্কোর পাও, দুর্বলতা ঝালাই করো।"
            : "Your debate sparring partner — argue, get scored, drill your weak spots."}
        </p>
      </header>

      <div className="flex-1 py-6">
        {view === "setup" && (
          <SetupScreen
            config={config}
            setConfig={setConfig}
            onStart={handleStart}
            onShowHistory={() => showHistory("setup")}
            ui={ui}
          />
        )}

        {view === "debate" && session && (
          <DebateScreen
            config={config}
            topic={session.topic}
            isDrill={session.isDrill}
            transcript={transcript}
            turnScores={turnScores}
            round={round}
            totalRounds={session.totalRounds}
            draft={draft}
            setDraft={setDraft}
            busy={busy}
            opening={opening}
            error={error}
            onSend={handleSend}
            onRetry={handleRetry}
            onQuit={() => setView("setup")}
            ui={ui}
            lang={lang}
          />
        )}

        {view === "report" && (
          <ReportScreen
            turnScores={turnScores}
            onDrill={handleDrill}
            onNewDebate={() => setView("setup")}
            onShowHistory={() => showHistory("report")}
            ui={ui}
            lang={lang}
          />
        )}

        {view === "history" && (
          <HistoryView history={history} onBack={() => setView(historyFrom)} ui={ui} lang={lang} />
        )}
      </div>

      <footer className="border-t border-stone-300 pt-3 text-xs text-stone-500">
        {lang === "bn"
          ? "এই বিতর্কগুলো এআই দিয়ে তৈরি অনুশীলন। স্কোরগুলো প্রশিক্ষণের মতামত, পরীক্ষার ফলাফল নয়।"
          : "These debates are practice generated by AI. Scores are training feedback, not examination results."}
      </footer>
    </main>
  );
}
