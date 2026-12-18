import { it, expect } from "vitest";
import {
  checks,
  make,
  spec,
  types,
  project,
  cost,
  dot,
  parse,
  type P,
} from "../src/lib/model";
import { course } from "../src/data/course";
import katex from "katex";
const vals = (t: number) => make(spec(t)).steps.map((s) => s.values);
function ref(t: number, rows: number[][]) {
  rows.forEach((r, i) =>
    r.forEach((v, j) => expect(vals(t)[i][j]).toBeCloseTo(v, 9)),
  );
}
it("А • три тарифа", () => {
  ref(0, [[2000], [15], [25], [8, 25], [20.5]]);
  ref(1, [[3600], [7], [24.5], [6, 24.5], [15.8], [25]]);
  ref(2, [[1700], [16.5], [25], [4, 21], [46]]);
  ref(4, [[0], [4], [200], [100]]);
  expect(vals(3)[4]).toEqual(["Да"]);
});
it("Б • оптимумы и границы", () => {
  ref(5, [[100 / 3, 200 / 3]]);
  ref(6, [[], [300, 0]]);
  ref(7, [[6], [2, 1]]);
  ref(8, [[400], [1260 / 17, 960 / 17]]);
  expect(project(1, 1, 1, 100, 1)).toEqual([1, 0]);
  expect(project(1, 1, 1, 1, 100)).toEqual([0, 1]);
  const step = make(spec(11)).steps[1];
  expect(checks(step, ["100", "50"])).toEqual([true, true]);
  expect(checks(step, ["−4", "76"])).toEqual([false, false]);
});
it("В • три разложения", () => {
  ref(12, [
    [7.5, 15],
    [7],
    [60 / 7, 15],
    [112.5],
    [225 / 28, 225 / 16],
    [15 / 28],
    [15 / 28],
    [15 / 14],
  ]);
  ref(13, [[0, 16], [1], [32, 0], [32], [32, 0], [32], [0], [32]]);
  ref(14, [
    [4.8, 6],
    [2],
    [48 / 7, 60 / 7],
    [33.6],
    [4.8, 6],
    [0],
    [72 / 35],
    [72 / 35],
  ]);
});
it("Г • переоценка", () => {
  ref(15, [[240], [15, 30], [7], [220], [110 / 7, 27.5]]);
  ref(16, [
    [120],
    [30, 60],
    [4],
    [200],
    [25, 100],
    [180],
    [22.5, 90],
    [-7.5],
    [2.5],
    [-5],
    [-15],
    [10],
  ]);
});
it("Д • баланс и статус", () => {
  ref(17, [[310], [3410 / 61, 17050 / 61]]);
  ref(18, [[700], [350, 385], [-50]]);
  ref(19, [[500], [500, 0], [-200]]);
  expect([17, 18, 19].map((t) => vals(t)[3][0])).toEqual([
    "Кредитор",
    "Заёмщик",
    "Заёмщик",
  ]);
});
it("ввод и точность", () => {
  for (const s of ["-1/2", "−0,5", "-.5"]) expect(parse(s)).toBe(-0.5);
  for (const s of ["1/0", "0x2", "", "1/2/3", "2+3"])
    expect(parse(s)).toBeNaN();
  expect(checks(make(spec(17)).steps[1], ["55,90", "279.51"])).toEqual([
    true,
    true,
  ]);
  expect(checks(make(spec(17)).steps[1], ["56", "280"])).toEqual([
    false,
    false,
  ]);
});
it("KaTeX", () =>
  course.forEach((c) =>
    c.form.forEach(([f]) => katex.renderToString(f, { throwOnError: true })),
  ));
types.forEach((name, t) =>
  it(name + " · 120 seed", () => {
    for (let seed = 1; seed <= 120; seed++) {
      const s = spec(t, seed),
        p = make(s),
        a = p.steps.map((x) => x.values as number[]);
      expect(p).toEqual(make(s));
      expect(make(spec(t, seed, 3)).steps.length).toBe(p.steps.length + 1);
      expect(make(spec(t, seed, 1)).steps.length).toBe(1);
      for (const v of p.steps)
        expect(checks(v, v.values.map(String)).every(Boolean)).toBe(true);
      for (const l of p.lines) {
        for (const [x, y] of [...l.path, ...l.dots])
          expect(x >= 0 && y >= 0 && Number.isFinite(x + y)).toBe(true);
        if (!p.g) {
          const [[, top], [h, y], [end]] = l.path,
            u = (top - y) / h,
            v = y / (end - h);
          expect(cost(h, h, u, v, 0)).toBeCloseTo(top - y);
          expect(u * h + v * (end - h)).toBeCloseTo(top);
          expect(cost(h, h, u, v, 0)).toBeCloseTo(
            cost(h + 1e-9, h, u, v, 0),
            6,
          );
          if (t === 3) expect(a[0][0]).toBeLessThan(a[2][0]);
        } else {
          const [[, Y], [X]] = l.path;
          for (const [x, y] of l.dots)
            expect(x / X + y / Y).toBeLessThanOrEqual(1 + 1e-8);
          if (t !== 7)
            expect(l.dots[0][0] / X + l.dots[0][1] / Y).toBeCloseTo(1, 9);
        }
      }
      if (p.g === 1) {
        const [[, Y], [X]] = p.lines[0].path,
          [x, y] = p.lines[0].dots[0];
        const f = (x: number, y: number) =>
          p.map === "sat"
            ? -((x - p.goal[0]) ** 2 + (y - p.goal[1]) ** 2)
            : p.map === "min"
              ? Math.min(x * p.ratio, y)
              : x + y / p.ratio;
        for (let k = 0; k <= 20; k++)
          expect(f(x, y) + 1e-7).toBeGreaterThanOrEqual(
            f((X * k) / 20, Y * (1 - k / 20)),
          );
      }
      if (p.g === 2 || p.g === 3) {
        const j = p.g === 2 ? 5 : 7;
        expect(a[j][0] + a[j + 1][0]).toBeCloseTo(a[j + 2][0], 9);
        const [old, mid, now] = p.lines;
        expect(
          old.dots[0][0] / mid.path[1][0] + old.dots[0][1] / mid.path[0][1],
        ).toBeCloseTo(1);
        for (const l of p.lines) {
          const [x, y] = l.dots[0];
          if (t === 13) expect(x * y).toBe(0);
          else if (t === 14)
            expect(x / y).toBeCloseTo(old.dots[0][0] / old.dots[0][1]);
          else expect(x * 2).toBeCloseTo(l.path[1][0]);
        }
        if (t === 16 || t === 15) {
          const [w, b] = old.dots[1],
            q = a[0][0] / old.path[0][1];
          expect(a[3][0]).toBeCloseTo(w * a[2][0] + q * b);
          expect(dot(now.dots[0], a[2][0], q)).toBeCloseTo(a[3][0]);
        }
      }
      if (p.g === 4) {
        const [[x, y], [m, b]] = p.lines[0].dots,
          R = 1 + Number(p.text.match(/(\d+)%/)![1]) / 100;
        expect((m - x) * R + b).toBeCloseTo(y, 8);
        if (t === 17) expect(y).toBeCloseTo(5 * x);
        if (t === 18) expect(y).toBeCloseTo(R * x);
        if (t === 19) expect(y).toBe(0);
      }
    }
  }),
);
