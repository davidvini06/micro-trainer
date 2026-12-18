import { useState, useEffect } from "react";
import { make, list, spec, types, groups } from "../lib/model";
import { questions } from "../data/course";
import { Fields, Solution } from "../components/Fields";
import { Graph } from "../components/Graph";
import { save, go, useStore, grade, fresh, finish } from "../state/store";
const pick = (a: number[]) => a[Math.floor(Math.random() * a.length)];
export function Timer() {
  const { exam: e } = useStore(),
    [now, N] = useState(Date.now);
  useEffect(() => {
    if (!e?.end) return;
    const tick = () => {
      N(Date.now());
      if (Date.now() >= e.end) finish();
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [e?.end]);
  const time = Math.max(0, Math.ceil(((e?.end || 0) - now) / 1000));
  return e ? (
    <button className="timer" onClick={() => go("Пробный зачёт")}>
      Зачёт ·{" "}
      {e.end
        ? Math.floor(time / 60) + ":" + String(time % 60).padStart(2, "0")
        : "без таймера"}
    </button>
  ) : null;
}
export function Exam() {
  const { exam: e, history } = useStore(),
    [mins, M] = useState(60),
    [n, N] = useState(2),
    [gs, G] = useState([0, 1, 2, 3, 4]),
    [confirm, C] = useState(false);
  if (!e)
    return (
      <>
        <div className="panel stack">
          <h2>Тренировочный формат</h2>
          <p>
            По одной задаче из выбранных разделов. За каждый полностью верный
            шаг и устный ответ даётся один балл. Разбор откроется после сдачи.
          </p>
          {groups.map((s, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={gs.includes(i)}
                onChange={() =>
                  G(gs.includes(i) ? gs.filter((g) => g !== i) : [...gs, i])
                }
              />{" "}
              {s}
            </label>
          ))}
          <label>
            Устные вопросы
            <select value={n} onChange={(e) => N(+e.target.value)}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            Время в минутах · 0 отключает таймер
            <input
              type="number"
              min="0"
              max="240"
              value={mins}
              onChange={(e) => M(+e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={
              !gs.length || mins < 0 || mins > 240 || !Number.isInteger(mins)
            }
            onClick={() => {
              const tasks = gs.map((g) => spec(pick(list(g)), fresh())),
                pool = questions.map((_, i) => i);
              save({
                exam: {
                  tasks,
                  answers: tasks.map(() => []),
                  oral: Array.from(
                    { length: n },
                    () =>
                      pool.splice(
                        Math.floor(Math.random() * pool.length),
                        1,
                      )[0],
                  ),
                  marks: [],
                  notes: [],
                  at: 0,
                  date: Date.now(),
                  end: mins ? Date.now() + mins * 60000 : 0,
                },
              });
            }}
          >
            Начать зачёт
          </button>
        </div>
        {history.length > 0 && (
          <button onClick={() => go("Итоги")}>
            История зачётов ({history.length})
          </button>
        )}
      </>
    );
  const { at, tasks, answers, oral, notes } = e,
    j = at - tasks.length,
    total = tasks.length + oral.length;
  function move(i: number) {
    save({ exam: { ...e!, at: i } });
    C(false);
    window.scrollTo(0, 0);
  }
  return (
    <>
      <div className="row">
        {Array.from({ length: total }, (_, i) => (
          <button
            key={i}
            className={i === at ? "active" : ""}
            onClick={() => move(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="panel" key={at}>
        {j < 0 ? (
          <Fields
            p={make(tasks[at])}
            v={answers[at]}
            edit={(v) =>
              save({
                exam: {
                  ...e,
                  answers: answers.map((a, i) => (i === at ? v : a)),
                },
              })
            }
          />
        ) : (
          <>
            <h2>Устный вопрос {j + 1}</h2>
            <p>{questions[oral[j]].q}</p>
            <textarea
              placeholder="Запиши тезисы ответа"
              value={notes[j] || ""}
              onChange={(a) => {
                const b = notes.slice();
                b[j] = a.target.value;
                save({ exam: { ...e, notes: b } });
              }}
            />
          </>
        )}
        <div className="row">
          {at > 0 && <button onClick={() => move(at - 1)}>Назад</button>}
          {at < total - 1 && (
            <button className="primary" onClick={() => move(at + 1)}>
              Далее →
            </button>
          )}
          <button onClick={() => C(!confirm)}>Сдать зачёт</button>
        </div>
        {confirm && (
          <div className="rule">
            <p>Пропуски дадут 0 баллов. Завершить попытку?</p>
            <button className="primary" onClick={finish}>
              Подтвердить сдачу
            </button>
          </div>
        )}
      </div>
    </>
  );
}
export function Results() {
  const { history: h } = useStore(),
    [i, I] = useState(0),
    e = h[i],
    { rows, score, total } = grade(e);
  return (
    <>
      <select
        aria-label="История"
        value={i}
        onChange={(a) => I(+a.target.value)}
      >
        {h.map((a, j) => (
          <option key={j} value={j}>
            {new Date(a.date).toLocaleString("ru")} · {grade(a).score}/
            {grade(a).total}
          </option>
        ))}
      </select>
      <h2>
        Баллы · {score} из {total}
      </h2>
      {e.oral.map((id, j) => (
        <div className="panel" key={j}>
          <b>{questions[id].q}</b>
          <p>Твой ответ · {e.notes[j] || "Без записи"}</p>
          <p>Эталон · {questions[id].a}</p>
          <div className="row">
            {["Не вспомнил", "Ответил верно"].map((s, k) => (
              <button
                key={k}
                className={e.marks[j] === k ? "active" : ""}
                onClick={() => {
                  const marks = e.marks.slice();
                  marks[j] = k;
                  save({
                    history: h.map((a, n) => (i === n ? { ...a, marks } : a)),
                  });
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ))}
      {e.tasks.map((s, j) => {
        const p = make(s);
        return (
          <details className="panel" key={i + "-" + j}>
            <summary>
              {types[s.t]} · {rows[j].filter(Boolean).length}/{rows[j].length}
            </summary>
            <p>{p.text}</p>
            {p.steps.map((a, k) => (
              <p key={k} className={rows[j][k] ? "ok" : "bad"}>
                {+rows[j][k]}/1 · {a.name} ·{" "}
                {e.answers[j][k]?.join(" ; ") || "Пропуск"}
              </p>
            ))}
            <Solution p={p} />
            <Graph p={p} />
          </details>
        );
      })}
      <button onClick={() => go("Пробный зачёт")}>Новая попытка</button>
    </>
  );
}
