import { it, expect } from "vitest";
import { boxOf, review, weightOf, type Deck } from "../src/lib/leitner";
import { focus, questions } from "../src/data/course";
import { types, make, spec } from "../src/lib/model";
it("Лейтнер · четыре перехода и возврат", () => {
  let deck: Deck = {};
  for (let i = 1; i <= 6; i++) {
    expect(boxOf(deck, "a")).toBe(Math.min(i, 5));
    deck = review(deck, "a", true);
  }
  expect(weightOf(1) / weightOf(5)).toBe(16);
  expect(boxOf(review(deck, "a", false), "a")).toBe(1);
});
it("Мини-тесты, теория и устные вопросы", () => {
  expect(focus.length).toBe(types.length);
  expect(questions.length).toBe(15);
  expect(
    new Set([...questions.map((a) => a.q), ...focus.map((a) => a[0])]).size,
  ).toBe(35);
  for (const [i, x] of focus.entries()) {
    expect(x.length).toBe(4);
    expect(x[1]).not.toBe(x[2]);
    const p = make(spec(i));
    for (const s of p.steps) expect(s.why.length).toBeGreaterThan(0);
  }
});
it("Поворот прямой через точку доходов", () => {
  for (const t of [17, 18, 19])
    for (let r = 2; r <= 40; r++) {
      const l = make(spec(t), r).lines[0];
      const [x, y] = l.dots[1];
      expect(l.path[0][1] - x * (1 + r / 100)).toBeCloseTo(y);
    }
});
