import { useSyncExternalStore } from "react";
import { spec, make, checks, list, type Spec } from "../lib/model";
import type { Deck } from "../lib/leitner";
export type Answers = string[][];
export type Session = {
  tasks: Spec[];
  answers: Answers[];
  oral: number[];
  notes: string[];
  marks: number[];
  end: number;
  at: number;
  date: number;
};
export const newWork = (s: Spec) => ({
  s,
  v: [] as Answers,
  at: 0,
  whole: false,
  checked: false,
  help: false,
  reveal: false,
  done: false,
});
type Mistake = { s: Spec; i: number; answer: string };
interface State {
  page: string;
  theme: string;
  tab: number;
  work: ReturnType<typeof newWork>;
  wins: number[];
  views: number;
  errors: Mistake[];
  deck: Deck;
  oral: Record<number, boolean>;
  exam?: Session;
  history: Session[];
}
const key = "micro-trainer.v1";
let data: State = {
  page: "Главная",
  theme: "dark",
  tab: 0,
  work: newWork(spec(0)),
  wins: [],
  views: 0,
  errors: [],
  deck: {},
  oral: {},
  history: [],
};
try {
  data = { ...data, ...JSON.parse(localStorage.getItem(key) || "{}") };
} catch {}
document.documentElement.dataset.theme = data.theme;
const subs = new Set<() => void>();
export function useStore() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => {
        subs.delete(cb);
      };
    },
    () => data,
  );
}
export function save(p: Partial<State>) {
  data = { ...data, ...p };
  document.documentElement.dataset.theme = data.theme;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    document.body.dataset.storage = "failed";
  }
  subs.forEach((cb) => cb());
}
export function go(page: string) {
  save({ page });
  window.scrollTo(0, 0);
}
export const fresh = () => Math.floor(Math.random() * 999999) + 1;
export function start(s: Spec) {
  save({ tab: 0, work: newWork(s) });
  go("Раздел");
}
export function work(a: Partial<State["work"]>) {
  save({ work: { ...data.work, ...a } });
}
export function check() {
  const w = data.work,
    p = make(w.s);
  if (w.done) return;
  const bad = p.steps.flatMap((s, i) =>
    (w.whole || i === w.at) && !checks(s, w.v[i]).every(Boolean)
      ? [{ s: w.s, i, answer: w.v[i]?.join(" ; ") || "Пропуск" }]
      : [],
  );
  if (bad.length) {
    const errors = [
      ...bad,
      ...data.errors.filter(
        (e) =>
          !bad.some(
            (b) => b.i === e.i && JSON.stringify(e.s) === JSON.stringify(b.s),
          ),
      ),
    ].slice(0, 300);
    save({ errors, work: { ...w, checked: true } });
    return;
  }
  const done = w.whole || w.at === p.steps.length - 1;
  save({
    wins:
      done && !w.help && !w.reveal && w.s.level > 1
        ? [...new Set([...data.wins, p.t])]
        : data.wins,
    work: { ...w, checked: false, at: done ? w.at : w.at + 1, done },
  });
}
export function grade(e: Session) {
  const rows = e.tasks.map((s, j) =>
    make(s).steps.map((a, i) => checks(a, e.answers[j][i]).every(Boolean)),
  );
  return {
    rows,
    score:
      rows.flat().filter(Boolean).length +
      e.marks.filter((x) => x === 1).length,
    total: rows.flat().length + e.oral.length,
  };
}
export function finish() {
  const e = data.exam;
  if (!e) return;
  const rows = grade(e).rows;
  const bad = rows.flatMap((row, j) =>
    row.flatMap((ok, i) =>
      ok
        ? []
        : [
            {
              s: e.tasks[j],
              i,
              answer: e.answers[j][i]?.join(" ; ") || "Пропуск",
            },
          ],
    ),
  );
  save({
    exam: undefined,
    history: [{ ...e, date: Date.now() }, ...data.history].slice(0, 50),
    errors: [...bad, ...data.errors].slice(0, 300),
    wins: [
      ...new Set([
        ...data.wins,
        ...e.tasks.filter((_, j) => rows[j].every(Boolean)).map((s) => s.t),
      ]),
    ],
  });
  go("Итоги");
}
export const readiness = (wins: number[], g: number) =>
  Math.round(
    (100 * list(g).filter((t) => wins.includes(t)).length) / list(g).length,
  );
