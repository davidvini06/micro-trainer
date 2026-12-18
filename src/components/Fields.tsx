import { checks, exact, type Problem, parse, type P } from "../lib/model";
import { Graph } from "./Graph";
import type { Answers } from "../state/store";
export function Solution({ p }: { p: Problem }) {
  return (
    <>
      {p.steps.map((s, i) => (
        <div key={i} className="rule">
          <b>
            {i + 1}. {s.name}
          </b>
          <p>{s.why}</p>
          <strong className="ok">
            {s.values
              .map((x) => (typeof x === "number" ? exact(x) : x))
              .join(" ; ")}
          </strong>
        </div>
      ))}
    </>
  );
}
export function Fields({
  p,
  v,
  edit,
  at,
  checked = false,
}: {
  p: Problem;
  v: Answers;
  edit: (a: Answers) => void;
  at?: number;
  checked?: boolean;
}) {
  function change(i: number, a: string[]) {
    const w = v.slice();
    w[i] = a;
    edit(w);
  }

  return (
    <>
      <p className="condition">{p.text}</p>
      <small>
        Вводи дробь или число с точностью до сотых (±0,005). Подойдут точка и
        запятая.
      </small>
      {p.t === 4 && <Graph p={p} hidden />}
      {p.steps.map((s, i) => {
        if (at !== undefined && i !== at) return null;
        const a = v[i] || [],
          res = checks(s, a);
        return (
          <div key={i} className="field">
            <b>
              {i + 1}. {s.name}
            </b>
            <div className="row">
              {s.values.map((_, j) => {
                const attr = {
                  value: a[j] ?? "",
                  className: checked ? (res[j] ? "right" : "wrong") : "",
                  "aria-label": s.name + " " + (j + 1),
                  onChange: (e: { target: { value: string } }) => {
                    const r = a.slice();
                    r[j] = e.target.value;
                    change(i, r);
                  },
                };
                return s.opts ? (
                  <select key={j} {...attr}>
                    <option value="">Выбери ответ</option>
                    {s.opts.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    key={j}
                    {...attr}
                    autoComplete="off"
                    placeholder={
                      s.point ? (p.g === 4 ? "c" : "x") + (j + 1) : "Ответ"
                    }
                  />
                );
              })}
            </div>
            {checked && (
              <small className={res.every(Boolean) ? "ok" : "bad"}>
                {res.every(Boolean)
                  ? "Верно"
                  : s.tie
                    ? "Проверь неотрицательность и равенство расходов бюджету."
                    : "Проверь " +
                      s.name.toLowerCase() +
                      (s.point
                        ? " · координаты " +
                          res.flatMap((r, k) => (r ? [] : [k + 1])).join(", ")
                        : "")}
              </small>
            )}
            {s.point && (
              <details>
                <summary>Поставить точку на графике</summary>
                <Graph
                  p={p}
                  hidden
                  mark={[parse(a[0]), parse(a[1])] as P}
                  pick={(x, y) => change(i, [x, y])}
                />
              </details>
            )}
          </div>
        );
      })}
    </>
  );
}
