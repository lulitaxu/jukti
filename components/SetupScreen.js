import { CRITERIA, TOPICS } from "../lib/topics";

const SIDE_LABEL = {
  en: { for: "For the motion", against: "Against the motion" },
  bn: { for: "প্রস্তাবের পক্ষে", against: "প্রস্তাবের বিপক্ষে" }
};

const DIFF_LABEL = {
  en: { school: "School", college: "College", university: "University" },
  bn: { school: "স্কুল", college: "কলেজ", university: "বিশ্ববিদ্যালয়" }
};

export default function SetupScreen({ config, setConfig, onStart, onShowHistory, ui }) {
  const lang = config.language;
  const custom = config.topicIndex === -1;

  return (
    <section>
      <h2 className="font-display text-2xl font-bold text-ink">{ui.setupTitle}</h2>
      <p className="mt-1 text-sm text-stone-600">{ui.setupIntro}</p>

      <div className="mt-6">
        <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {ui.language}
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {["en", "bn"].map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setConfig({ ...config, language: l })}
              className={`rounded border px-3 py-2 text-sm font-semibold ${
                config.language === l
                  ? "border-accent bg-accent text-white"
                  : "border-stone-300 bg-white text-ink"
              }`}
            >
              {l === "en" ? "English" : "বাংলা"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {ui.topic}
        </label>
        <div className="mt-2 space-y-2">
          {TOPICS.map((t, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setConfig({ ...config, topicIndex: i, customTopic: "" })}
              className={`block w-full rounded border px-3 py-2 text-left text-sm ${
                config.topicIndex === i
                  ? "border-accent bg-accent-soft font-semibold text-ink"
                  : "border-stone-300 bg-white text-ink"
              }`}
            >
              {lang === "bn" ? t.bn : t.en}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setConfig({ ...config, topicIndex: -1 })}
            className={`block w-full rounded border px-3 py-2 text-left text-sm ${
              custom
                ? "border-accent bg-accent-soft font-semibold text-ink"
                : "border-stone-300 bg-white text-ink"
            }`}
          >
            {ui.ownTopic}
          </button>
          {custom && (
            <input
              type="text"
              value={config.customTopic}
              maxLength={200}
              onChange={(e) => setConfig({ ...config, customTopic: e.target.value })}
              placeholder={ui.ownTopicPlaceholder}
              className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
            {ui.yourSide}
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {["for", "against"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setConfig({ ...config, side: s })}
                className={`rounded border px-3 py-2 text-sm font-semibold ${
                  config.side === s
                    ? "border-accent bg-accent text-white"
                    : "border-stone-300 bg-white text-ink"
                }`}
              >
                {SIDE_LABEL[lang][s]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
            {ui.difficulty}
          </label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {["school", "college", "university"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setConfig({ ...config, difficulty: d })}
                className={`rounded border px-3 py-2 text-sm font-semibold ${
                  config.difficulty === d
                    ? "border-accent bg-accent text-white"
                    : "border-stone-300 bg-white text-ink"
                }`}
              >
                {DIFF_LABEL[lang][d]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onStart}
        disabled={custom && config.customTopic.trim().length === 0}
        className="mt-8 w-full rounded bg-accent px-4 py-3 font-display text-lg font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {ui.start}
      </button>
      <button
        type="button"
        onClick={onShowHistory}
        className="mt-3 w-full rounded border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-ink"
      >
        {ui.viewHistory}
      </button>

      <p className="mt-6 hidden text-xs text-stone-500 sm:block">{ui.criteriaNote}</p>
      <ul className="mt-2 hidden grid-cols-4 gap-2 sm:grid">
        {CRITERIA.map((c) => (
          <li key={c.key} className="rounded border border-stone-200 bg-white px-2 py-1 text-center text-xs font-semibold text-stone-600">
            {lang === "bn" ? c.labelBn : c.labelEn}
          </li>
        ))}
      </ul>
    </section>
  );
}
