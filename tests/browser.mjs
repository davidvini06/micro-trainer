import { chromium } from "playwright";
import assert from "node:assert/strict";
import { make } from "../src/lib/model.ts";
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
});
try {
  for (const width of [390, 1440]) {
    const page = await b.newPage({
      viewport: { width, height: 900 },
      hasTouch: width === 390,
    });
    page.setDefaultTimeout(3500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (r.url().startsWith("http")) errors.push(r.url());
    });
    const get = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("micro-trainer.v1")));
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    async function nav(name) {
      if (width === 390) await click("Меню");
      await page
        .locator("aside button")
        .filter({ hasText: name })
        .first()
        .click();
    }
    async function fits() {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        await page.locator("h1").innerText(),
      );
    }
    await page.goto(new URL("../dist/index.html", import.meta.url).href);
    await fits();
    await click("Продолжить");
    const input = page.locator(".field input:visible");
    await input.fill("9");
    await click("Проверить");
    await click("Проверить");
    assert.equal((await get()).errors.length, 1);
    for (const a of [["2000"], ["15"], ["25"], ["8", "25"], ["20,5"]]) {
      for (let j = 0; j < a.length; j++) await input.nth(j).fill(a[j]);
      await click("Проверить");
    }
    assert.deepEqual((await get()).wins, [0]);
    await page.getByText("Практикум · построй бюджетную границу").click();
    const graph = page.locator("details.panel svg").first();
    if (width === 390) await graph.tap();
    else await graph.click();
    const coords = page.locator("details.panel input");
    assert.notEqual(await coords.first().inputValue(), "");
    for (const [i, value] of ["0", "25", "8", "25", "20.5", "0"].entries())
      await coords.nth(i).fill(value);
    await click("Проверить построение");
    await page.getByText("Граница построена верно.").waitFor();
    await fits();
    await nav("Генератор");
    await page.locator("select").last().selectOption("3");
    await page.locator("input[type=number]").fill("321");
    await click("Начать");
    assert.equal(await page.locator("h1").innerText(), "Определи метод");
    const mixed = make((await get()).work.s);
    await page.locator(".field select").first().selectOption(mixed.method);
    await click("Проверить");
    await click("Целиком");
    await click("Полное решение");
    await fits();
    await nav("Светлая тема");
    if (width === 390)
      await page.locator(".scrim").click({ position: { x: 350, y: 100 } });
    await page.reload();
    assert.equal(
      await page.locator("html").getAttribute("data-theme"),
      "light",
    );
    for (const name of [
      "Бюджетное",
      "Предпочтения",
      "Слуцкому",
      "запасы",
      "Межвременной",
    ]) {
      await nav(name);
      await click("Теория");
      await page.locator("input[type=range]").press("ArrowRight");
      await fits();
      assert.equal(await page.locator(".katex-error").count(), 0);
      await click("Справочник");
      await fits();
    }
    await nav("Тёмная тема");
    if (width === 390)
      await page.locator(".scrim").click({ position: { x: 350, y: 100 } });
    await nav("Карточки");
    await click("Показать ответ");
    await page.locator(".actions .ok").click();
    await nav("Пробный зачёт");
    if (width === 390) await page.locator("input[type=number]").fill("0");
    await click("Начать зачёт");
    const e = (await get()).exam;
    assert.equal(e.tasks.length, 5);
    assert.equal(e.oral.length, 2);
    for (let j = 0; j < 5; j++) {
      const p = make(e.tasks[j]);
      await fits();
      assert.equal(await button("Подсказка").count(), 0);
      for (const [i, s] of p.steps.entries()) {
        const line = page.locator(".field").nth(i);
        if (s.opts) await line.locator("select").selectOption(s.values[0]);
        else
          for (const [k, x] of s.values.entries())
            await line.locator("input").nth(k).fill(x.toFixed(4));
      }
      if (j === 2) {
        const old = (await get()).exam;
        await page.reload();
        assert.deepEqual((await get()).exam, old);
        assert.equal(
          await page
            .locator(".field")
            .first()
            .locator("input")
            .first()
            .inputValue(),
          old.answers[j][0][0],
        );
      }
      await click("Далее →");
    }
    await page.locator("textarea").fill("Тезисы 1");
    await click("Далее →");
    await page.locator("textarea").fill("Тезисы 2");
    await click("Сдать зачёт");
    await click("Подтвердить сдачу");
    await button("Ответил верно").first().click();
    await button("Ответил верно").last().click();
    const score = await page.locator("h2").first().innerText();
    const [a, z] = score.match(/\d+/g);
    assert.equal(a, z);
    await page.locator("summary").last().click();
    await fits();
    await page.reload();
    assert.equal((await get()).history.length, 1);
    await click("Новая попытка");
    await page.locator("input[type=number]").fill("1");
    await page.clock.install();
    await click("Начать зачёт");
    await page.clock.fastForward(61000);
    await page.getByRole("heading", { name: "Итоги" }).waitFor();
    assert.equal((await get()).history.length, 2);
    assert.deepEqual(errors, []);
    console.log(width, score, "OK");
    await page.close();
  }
} finally {
  await b.close();
}
