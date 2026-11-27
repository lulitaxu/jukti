import { CRITERIA } from "../lib/topics";

export function summarise(turnScores) {
  const averages = {};
  for (const { key } of CRITERIA) {
    const sum = turnScores.reduce((acc, s) => acc + (s.scores[key]?.score || 0), 0);
    averages[key] = turnScores.length ? Math.round((sum / turnScores.length) * 10) / 10 : 0;
  }
  let strongest = CRITERIA[0].key;
  let weakest = CRITERIA[0].key;
  for (const { key } of CRITERIA) {
    if (averages[key] > averages[strongest]) strongest = key;
    if (averages[key] < averages[weakest]) weakest = key;
  }
  const total = Math.round(CRITERIA.reduce((acc, { key }) => acc + averages[key], 0) * 10) / 10;
  const fallacies = turnScores.flatMap((s) => s.fallacies || []);
  return { averages, strongest, weakest, total, fallacies };
}

function label(key, lang) {
  const c = CRITERIA.find((x) => x.key === key);
  return lang === "bn" ? c.labelBn : c.labelEn;
}

export default function ReportScreen({ turnScores, onDrill, onNewDebate, onShowHistory, ui, lang }) {
  const { averages, strongest, weakest, total, fallacies } = summarise(turnScores);

  return (
    <section>
      <h2 className="font-display text-2xl font-bold text-ink">{ui.reportTitle}</h2>
      <p className="mt-1 text-sm text-stone-600">
        {ui.totalScore}: <strong className="text-ink">{total}</strong>
      </p>

      <div className="mt-5 space-y-3">
        {CRITERIA.map(({ key, labelEn, labelBn }) => (
          <div key={key} className="rounded border border-stone-300 bg-white p-3">
            <div className="flex items-baseline justify-between">
              <span className="font-semibold text-ink">{lang === "bn" ? labelBn : labelEn}</span>
              <span className="font-display text-lg font-bold text-ink">{averages[key]} / 10</span>
            </div>
            <div className="mt-2 h-2 w-full rounded bg-stone-200">
              <div className="h-2 rounded bg-accent" style={{ width: `${averages[key] * 10}%` }} />
            </div>
            {key === strongest && (
              <p className="mt-1 text-xs font-bold text-accent">{ui.strongest}</p>
            )}
            {key === weakest && strongest !== weakest && (
              <p className="mt-1 text-xs font-bold text-accent">{ui.weakest}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 rounded border border-stone-300 bg-white p-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {ui.fallaciesCommitted}
        </h3>
        {fallacies.length === 0 ? (
          <p className="mt-2 text-sm text-stone-700">{ui.noFallacies}</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {fallacies.map((f, i) => (
              <li key={i} className="text-sm text-stone-700">
                <span className="font-bold capitalize text-accent">{f.name}</span>
                {f.explanation ? <span> — {f.explanation}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 rounded border border-accent bg-accent-soft p-4">
        <p className="text-sm text-stone-700">
          {ui.weakest}: <strong className="text-ink">{label(weakest, lang)}</strong>. {ui.drillNote}
        </p>
        <button
          type="button"
          onClick={() => onDrill(weakest)}
          className="mt-3 w-full rounded bg-accent px-4 py-3 font-display text-lg font-bold text-white"
        >
          {ui.drill}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onNewDebate}
          className="rounded border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-ink"
        >
          {ui.newDebate}
        </button>
        <button
          type="button"
          onClick={onShowHistory}
          className="rounded border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-ink"
        >
          {ui.viewHistory}
        </button>
      </div>
    </section>
  );
}
