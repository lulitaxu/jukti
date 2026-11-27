import { CRITERIA, MAX_TURN_CHARS } from "../lib/topics";

function ScorePanel({ turnScores, ui, lang }) {
  if (!turnScores || turnScores.length === 0) return null;
  const last = turnScores[turnScores.length - 1];
  const averages = {};
  for (const { key } of CRITERIA) {
    const sum = turnScores.reduce((acc, s) => acc + (s.scores[key]?.score || 0), 0);
    averages[key] = Math.round((sum / turnScores.length) * 10) / 10;
  }
  const allFallacies = turnScores.flatMap((s) => s.fallacies || []);

  return (
    <aside className="rounded border border-stone-300 bg-white p-4">
      <h3 className="font-display text-base font-bold text-ink">{ui.scoresSoFar}</h3>
      <div className="mt-3 space-y-3">
        {CRITERIA.map(({ key, labelEn, labelBn }) => (
          <div key={key}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-ink">{lang === "bn" ? labelBn : labelEn}</span>
              <span className="text-stone-600">
                {ui.lastTurn}: <strong className="text-ink">{last.scores[key]?.score}</strong>
                {" · "}
                {ui.average}: <strong className="text-ink">{averages[key]}</strong>
              </span>
            </div>
            <div className="mt-1 h-2 w-full rounded bg-stone-200">
              <div
                className="h-2 rounded bg-accent"
                style={{ width: `${(averages[key] / 10) * 100}%` }}
              />
            </div>
            {last.scores[key]?.feedback && (
              <p className="mt-1 text-xs text-stone-600">{last.scores[key].feedback}</p>
            )}
          </div>
        ))}
      </div>
      {allFallacies.length > 0 && (
        <div className="mt-4 border-t border-stone-200 pt-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">{ui.fallacies}</h4>
          <ul className="mt-2 space-y-2">
            {allFallacies.map((f, i) => (
              <li key={i} className="text-xs text-stone-700">
                <span className="font-bold capitalize text-accent">{f.name}</span>
                {f.explanation ? <span> — {f.explanation}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

export default function DebateScreen({
  config,
  topic,
  isDrill,
  transcript,
  turnScores,
  round,
  totalRounds,
  draft,
  setDraft,
  busy,
  opening,
  error,
  onSend,
  onRetry,
  onQuit,
  ui,
  lang
}) {
  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            {ui.round} {Math.min(round, totalRounds)} {ui.of} {totalRounds}
            {isDrill ? ` · ${ui.drillBadge}` : ""}
          </p>
          <h2 className="mt-1 font-display text-xl font-bold leading-snug text-ink">{topic}</h2>
        </div>
        <button
          type="button"
          onClick={onQuit}
          className="rounded border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-ink"
        >
          {ui.quit}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {transcript.map((t, i) => (
            <article
              key={i}
              className={`rounded border p-3 ${
                t.speaker === "user"
                  ? "border-stone-300 bg-white"
                  : "border-accent bg-accent-soft"
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {t.speaker === "user" ? ui.youLabel : ui.opponentLabel}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">{t.text}</p>
            </article>
          ))}

          {busy && (
            <p className="rounded border border-dashed border-stone-300 bg-white p-3 text-sm text-stone-600" role="status">
              {opening ? ui.openingLoading : ui.thinking}
            </p>
          )}

          {error && (
            <div className="rounded border border-accent bg-accent-soft p-3" role="alert">
              <p className="text-sm font-bold text-ink">{ui.errorTitle}</p>
              <p className="mt-1 text-sm text-stone-700">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 rounded bg-accent px-3 py-1 text-sm font-semibold text-white"
              >
                {ui.retry}
              </button>
            </div>
          )}

          {!busy && !error && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {ui.yourTurn} · {ui.round} {round}
              </label>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value.slice(0, MAX_TURN_CHARS))}
                rows={5}
                placeholder={ui.turnPlaceholder}
                className="mt-2 w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent"
              />
              <div className="mt-1 flex items-center justify-between">
                <span className="text-xs text-stone-500">
                  {draft.length} / {MAX_TURN_CHARS} {ui.characters}
                </span>
                <button
                  type="button"
                  onClick={onSend}
                  disabled={draft.trim().length === 0}
                  className="rounded bg-accent px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {ui.send}
                </button>
              </div>
            </div>
          )}
        </div>

        <ScorePanel turnScores={turnScores} ui={ui} lang={lang} />
      </div>
    </section>
  );
}
