import { useState } from "react";
import { course, focus } from "../data/course";
import { make, spec, group, type P } from "../lib/model";
import { Graph } from "../components/Graph";
import { Formula } from "../components/RichText";
import { Solution } from "../components/Fields";
export function Lesson({
  t,
  refOnly,
  start,
}: {
  t: number;
  refOnly: boolean;
  start: () => void;
}) {
  const g = group(t),
    c = course[g],
    [v, set] = useState(0),
    [ans, choose] = useState("");
  const lo = g < 2 ? 0.95 : g === 4 ? 2 : 1,
    hi = g < 2 ? 1.5 : g === 4 ? 40 : 12;
  const ends = [lo, hi].flatMap((k) =>
    make(spec(t), k).lines.flatMap((l) => l.path.concat(l.dots)),
  );
  const domain = [0, 1].map((i) =>
    Math.ceil(1.1 * Math.max(...ends.map((a) => a[i]))),
  ) as P;
  const p = { ...make(spec(t), v), domain },
    [q, a, b, why] = focus[t];
  return (
    <>
      <div className="panel">
        <h2>{refOnly ? "Формулы и условия" : "Как узнать тип задачи"}</h2>
        {!refOnly && (
          <>
            <p>{c.intro}</p>
            <p>{c.sign}</p>
          </>
        )}
        {c.form.map(([f, d]) => (
          <div key={f} className="rule">
            <Formula tex={f} />
            {d}
          </div>
        ))}
        <p className="warn">Частая ошибка</p>
        {c.error}
      </div>
      {!refOnly && (
        <>
          <div className="panel">
            <h2>Исследуй модель</h2>
            <p>{p.text}</p>
            <label>
              {g < 2
                ? "Множитель дохода"
                : g === 4
                  ? "Ставка, %"
                  : "Новая цена первого блага"}{" "}
              · {v || [1, 1, [7, 1, 2][t - 12], t === 15 ? 7 : 4, 10][g]}
              <input
                type="range"
                min={lo}
                max={hi}
                step={g < 2 ? 0.05 : 1}
                value={v || [1, 1, [7, 1, 2][t - 12], t === 15 ? 7 : 4, 10][g]}
                onChange={(e) => set(+e.target.value)}
              />
            </label>
            <p>{p.formula}</p>
            <Graph p={p} />
            <details>
              <summary>Пошаговый пример с этими числами</summary>
              <Solution p={p} />
            </details>
          </div>
          <div className="panel">
            <h2>Мини-тест</h2>
            <p>{q}</p>
            <div className="row">
              {[a, b].sort().map((s) => (
                <button
                  key={s}
                  className={s === ans ? "active" : ""}
                  onClick={() => choose(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            {ans && (
              <p className={ans === a ? "ok" : "bad"}>
                {ans === a ? "Верно. " : "Попробуй ещё. "}
                {why}
              </p>
            )}
          </div>
        </>
      )}
      <button className="primary" onClick={start}>
        Решить задачу →
      </button>
    </>
  );
}
