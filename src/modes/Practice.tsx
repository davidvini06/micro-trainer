import {
  checks,
  groups,
  list,
  types,
  make,
  spec,
  group,
  pages,
} from "../lib/model";
import { useStore, go, work, start, fresh, save, check } from "../state/store";
import { Graph, Drawing } from "../components/Graph";
import { Fields, Solution } from "../components/Fields";
import { Lesson } from "../learn/Lesson";
import { useState } from "react";
import { course } from "../data/course";
export function Generator() {
  const [t, T] = useState(-1),
    [seed, S] = useState(fresh),
    [level, L] = useState(2);
  const target = t === -1 ? (Math.imul(seed, 31) >>> 0) % types.length : t;
  return (
    <div className="panel stack">
      <label>
        Тип задачи
        <select value={t} onChange={(e) => T(+e.target.value)}>
          <option value={-1}>Случайный из всех разделов</option>
          {types.map((s, i) => (
            <option key={i} value={i}>
              {groups[group(i)]} · {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        Сложность
        <select value={level} onChange={(e) => L(+e.target.value)}>
          {["Применение формулы", "Многошаговая задача", "Определи метод"].map(
            (s, i) => (
              <option value={i + 1} key={i}>
                {i + 1}. {s}
              </option>
            ),
          )}
        </select>
      </label>
      <label>
        Номер варианта (seed)
        <input
          type="number"
          min="1"
          max="999999"
          value={seed || ""}
          onChange={(e) => S(+e.target.value)}
        />
      </label>
      <div className="row">
        <button
          className="primary"
          disabled={!Number.isInteger(seed) || seed < 1 || seed > 999999}
          onClick={() => start(spec(target, seed, level))}
        >
          Начать
        </button>
        <button onClick={() => S(fresh())}>Другой номер</button>
      </div>
    </div>
  );
}
export function Practice() {
  const { work: w, tab, views } = useStore(),
    { s, v, at, whole, done, checked, reveal } = w,
    { t, seed, level } = s,
    p = make(s),
    g = p.g,
    blind = level === 3 && !done && !reveal;
  const step = p.steps[at];
  return (
    <>
      {!blind && (
        <>
          <div className="row tabs">
            {["Задачи", "Теория", "Справочник"].map((v, i) => (
              <button
                className={i === tab ? "active" : ""}
                key={i}
                onClick={() => save({ tab: i })}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="row toolbar">
            <select
              aria-label="Тип задачи"
              value={t}
              onChange={(e) => {
                const n = +e.target.value;
                save({
                  work: {
                    ...w,
                    s: spec(n, pages[n] ? 0 : fresh()),
                    at: 0,
                    v: [],
                    done: false,
                    reveal: false,
                    help: false,
                    checked: false,
                  },
                });
              }}
            >
              {list(g).map((i) => (
                <option key={i} value={i}>
                  {types[i]}
                </option>
              ))}
            </select>
            {!tab && (
              <>
                <button
                  disabled={!pages[t]}
                  className={!seed ? "active" : ""}
                  onClick={() => seed && start(spec(t))}
                >
                  Из конспекта
                </button>
                <button
                  className={seed ? "active" : ""}
                  onClick={() => start(spec(t, fresh()))}
                >
                  Новый вариант
                </button>
              </>
            )}
          </div>
        </>
      )}
      {tab && !blind ? (
        <Lesson
          key={t}
          t={t}
          refOnly={tab === 2}
          start={() => start(spec(t, pages[t] ? 0 : fresh()))}
        />
      ) : (
        <>
          <div className="panel">
            <div className="row between">
              <small>
                {seed ? "Вариант № " + seed : "Конспект · стр. " + pages[t]} ·{" "}
                {["", "Формула", "Практика", "Выбор метода"][level]}
              </small>
              {!done && (
                <div className="row">
                  {["По шагам", "Целиком"].map((a, i) => (
                    <button
                      key={i}
                      className={whole === !!i ? "active" : ""}
                      onClick={() =>
                        work({ whole: !!i, checked: false, at: 0 })
                      }
                    >
                      {a}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {done ? (
              <>
                <h2 className="ok">Задача решена</h2>
                <p>
                  {w.help || reveal
                    ? "С поддержкой"
                    : level === 1
                      ? "Разминка пройдена"
                      : "Самостоятельное решение зачтено"}
                </p>
                <p>{p.text}</p>
                <button
                  className="primary"
                  onClick={() =>
                    start(spec(t, fresh(), level === 1 ? 2 : level))
                  }
                >
                  Следующий вариант →
                </button>
              </>
            ) : (
              <>
                {!whole && (
                  <>
                    <p>
                      Шаг {at + 1} из {p.steps.length}
                    </p>
                    <progress max={p.steps.length} value={at} />
                    {at > 0 && (
                      <small>
                        {p.steps
                          .slice(0, at)
                          .map((a, i) => a.name + " → " + v[i].join(" ; "))
                          .join(" · ")}
                      </small>
                    )}
                  </>
                )}
                <Fields
                  p={p}
                  v={v}
                  edit={(v) => work({ v, checked: false })}
                  at={whole ? undefined : at}
                  checked={checked}
                />
                <div className="row">
                  <button
                    className="primary"
                    disabled={!whole && !v[at]?.some(Boolean)}
                    onClick={check}
                  >
                    Проверить
                  </button>
                  <button onClick={() => work({ help: true })}>
                    Подсказка
                  </button>
                  {!reveal && (
                    <button
                      onClick={() =>
                        save({ views: views + 1, work: { ...w, reveal: true } })
                      }
                    >
                      Полное решение
                    </button>
                  )}
                </div>
                {w.help && (
                  <p className="warn">
                    {whole
                      ? p.steps.find(
                          (_, i) => !checks(p.steps[i], v[i]).every(Boolean),
                        )?.why || course[g].sign
                      : step.name === "Определи метод"
                        ? course[g].sign
                        : step.why}
                  </p>
                )}
              </>
            )}
          </div>
          {t !== 4 && !blind && <Drawing key={t + "-" + seed} p={p} />}
          {(done || reveal) && (
            <div className="panel">
              <h2>Разбор</h2>
              <p>{p.reason}</p>
              <Solution p={p} />
              <Graph key={t} p={p} />
            </div>
          )}
          <button onClick={() => go("Генератор")}>Настроить сложность</button>
        </>
      )}
    </>
  );
}
