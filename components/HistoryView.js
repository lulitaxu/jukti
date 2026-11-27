import { CRITERIA } from "../lib/topics";

export default function HistoryView({ history, onBack, ui, lang }) {
  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold text-ink">{ui.historyTitle}</h2>
        <button
          type="button"
          onClick={onBack}
          className="rounded border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-ink"
        >
          {ui.back}
        </button>
      </div>

      {history.length === 0 ? (
        <p className="mt-6 rounded border border-dashed border-stone-300 bg-white p-4 text-sm text-stone-600">
          {ui.historyEmpty}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {history.map((h, i) => (
            <li key={i} className="rounded border border-stone-300 bg-white p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-ink">
                  {h.topic}
                  {h.isDrill ? (
                    <span className="ml-2 rounded bg-accent px-2 py-0.5 text-xs font-bold text-white">
                      {ui.drillBadge}
                    </span>
                  ) : null}
                </p>
                <p className="text-xs text-stone-500">
                  {new Date(h.date).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                  })}
                </p>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {CRITERIA.map(({ key, labelEn, labelBn }) => (
                  <div key={key} className="text-center">
                    <p className="text-xs text-stone-500">{lang === "bn" ? labelBn : labelEn}</p>
                    <p className="font-display text-base font-bold text-ink">{h.averages[key]}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-stone-600">
                {ui.totalScore}: <strong className="text-ink">{h.total}</strong>
                {" · "}
                {ui.weakest}:{" "}
                <strong className="text-ink">
                  {(() => {
                    const c = CRITERIA.find((x) => x.key === h.weakest);
                    return lang === "bn" ? c.labelBn : c.labelEn;
                  })()}
                </strong>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
