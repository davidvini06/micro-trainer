import { Rng } from "./random.ts";
export const groups = [
  "Бюджетное ограничение",
  "Предпочтения и выбор",
  "Разложение по Слуцкому",
  "Начальные запасы",
  "Межвременной выбор",
];
export const letters = "АБВГД";
export const types = [
  "Купон",
  "Абонемент",
  "Скидка после порога",
  "Смена тарифа",
  "Тариф по графику",
  "Комплементы",
  "Заменители",
  "Доступное насыщение",
  "Недоступное насыщение",
  "Антиблаго",
  "Нейтральное благо",
  "Равная отдача",
  "Кобб — Дуглас",
  "Смена угла",
  "Фиксированные пропорции",
  "Логарифмы и субсидия",
  "Запас и налог",
  "Два периода · минимум",
  "Два периода · произведение",
  "Два периода · сумма",
];
export const pages = [
  "2–3",
  "4",
  "5",
  "6–8",
  "",
  "9–11",
  "12–14",
  "15",
  "17",
  "16",
  "18",
  "",
  "19–23",
  "25–27",
  "28–31",
  "24",
  "32–39",
  "40–42",
  "43–45",
  "46–47",
];
export const group = (t: number) => [5, 12, 15, 17, 20].findIndex((n) => t < n);
export const list = (g: number) =>
  types.map((_, i) => i).filter((i) => group(i) === g);
export type P = [number, number];
export type Step = {
  name: string;
  values: (number | string)[];
  why: string;
  opts?: string[];
  point?: boolean;
  tie?: P;
};
export type Line = { label: string; path: P[]; dots: P[]; fill?: boolean };
export type Spec = { t: number; seed: number; level: number };
export const spec = (t: number, seed = 0, level = 2) => ({ t, seed, level });
export const fmt = (x: number) => String(+x.toFixed(4)).replace(".", ",");
export function exact(x: number) {
  for (let d = 1; d <= 1000; d++)
    if (Math.abs(x * d - Math.round(x * d)) < 1e-8)
      return d === 1 ? fmt(x) : Math.round(x * d) + "/" + d + " ≈ " + fmt(x);
  return fmt(x);
}
export function parse(s = "") {
  const a = s
    .trim()
    .replace(/−/g, "-")
    .replace(/,/g, ".")
    .split(/\s*\/\s*/);
  if (a.length > 2 || a.some((z) => !/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(z)))
    return NaN;
  const x = Number(a[0]) / Number(a[1] ?? 1);
  return Number.isFinite(x) ? x : NaN;
}
export function checks(s: Step, v: string[] = []) {
  if (s.tie) {
    const [a, b] = s.tie,
      x = parse(v[0]),
      y = parse(v[1]);
    const ok =
      x >= 0 &&
      y >= 0 &&
      Math.abs(x / a + y / b - 1) <= 0.005001 * (1 / a + 1 / b);
    return [ok, ok];
  }
  return s.values.map((n, i) =>
    typeof n === "string"
      ? v[i] === n
      : Math.abs(parse(v[i]) - n) <= 0.005000001,
  );
}
export function project(
  m: number,
  p: number,
  q: number,
  a: number,
  b: number,
): P {
  const k = Math.max(0, (p * a + q * b - m) / (p * p + q * q));
  return a < k * p
    ? [0, m / q]
    : b < k * q
      ? [m / p, 0]
      : [a - k * p, b - k * q];
}
export const cost = (x: number, h: number, u: number, v: number, f: number) =>
  f + u * Math.min(h, x) + v * Math.max(0, x - h);
export const dot = ([x, y]: P, p: number, q: number) => p * x + q * y;
export const pair = ([x, y]: P) => "(" + fmt(x) + "; " + fmt(y) + ")";
export function make({ t, seed, level }: Spec, scale = 0) {
  const rng = new Rng(seed);
  const rand = (n: number) => rng.int(0, n - 1);
  const g = group(t),
    steps: Step[] = [],
    lines: Line[] = [];
  let text = "",
    formula = "",
    map = "",
    goal: P = [0, 0],
    ratio = 1,
    method = "",
    reason = "";
  function add(
    name: string,
    val: number | string | P,
    why: string,
    opts?: string[],
    tie?: P,
  ) {
    steps.push({
      name,
      values: Array.isArray(val) ? val : [val],
      why,
      opts,
      point: Array.isArray(val),
      tie,
    });
  }
  function budget(
    label: string,
    m: number,
    p: number,
    q: number,
    d: P,
    extra: P[] = [],
  ) {
    lines.push({
      label,
      path: [
        [0, m / q],
        [m / p, 0],
      ],
      dots: [d, ...extra],
    });
  }
  if (!g) {
    const m = (seed ? 5000 + rand(21) * 100 : 5000) * (scale || 1),
      q = seed ? 100 + 50 * rand(4) : 200,
      x = seed ? 11 + rand(3) : 13;
    const tariffs = [
      [seed ? 8 + rand(3) : 8, 0, seed ? 300 + 50 * rand(4) : 400, 0],
      [
        seed ? 5 + rand(3) : 6,
        0,
        seed ? 450 + 50 * rand(3) : 500,
        seed ? 100 + 50 * rand(3) : 100,
      ],
      [
        seed ? 3 + rand(4) : 4,
        seed ? 200 + 50 * rand(4) : 200,
        seed ? 50 + 50 * rand(2) : 100,
        0,
      ],
    ];
    const k = t === 4 ? (seed ? rand(3) : 2) : t === 3 ? 0 : t;
    text =
      "Доход " +
      m +
      ", цена второго блага " +
      q +
      ". Объём x₁ измеряется в МБ. ";
    method =
      t === 4
        ? "Восстановить расходы по наклонам"
        : "Разбить расходы по порогу";
    reason =
      "На каждом участке наклон границы равен минус цене дополнительного МБ, делённой на цену второго блага.";
    for (const j of t === 3 ? [0, 1] : [k]) {
      const [h, u, v, f] = tariffs[j],
        tag = "АБВ"[j],
        c = cost(x, h, u, v, f),
        b = m - f - u * h,
        end = h + b / v,
        y = b / q;
      const path: P[] = [
        [0, (m - f) / q],
        [h, y],
        [end, 0],
      ];
      lines.push({
        label: "Тариф " + tag + (f ? " с подключением" : ""),
        path,
        dots: [...path, ...(f ? [[0, m / q] as P] : [])],
        fill: true,
      });
      const eq =
        "C = " +
        f +
        " + " +
        u +
        "·min(x₁, " +
        h +
        ") + " +
        v +
        "·max(0, x₁ − " +
        h +
        ")";
      formula +=
        tag +
        " · " +
        eq +
        ".  x₂ ≤ (" +
        m +
        " − C)/" +
        q +
        ". " +
        (f ? "При отказе доступно (0; " + fmt(m / q) + "). " : "");
      if (t === 4) {
        text +=
          "По отмеченным координатам линии подключения восстанови тариф. Если есть плата, отказ показан отдельной точкой.";
        add(
          "Плата за подключение",
          f,
          "m − p₂·y₀ = " + m + " − " + q + "·" + fmt(path[0][1]),
        );
        add("Порог в МБ", h, "Абсцисса излома " + h);
        add(
          "Цена до порога",
          u,
          "−p₂·Δy/Δx = " +
            q +
            "·(" +
            fmt(path[0][1]) +
            " − " +
            fmt(y) +
            ")/" +
            h,
        );
        add(
          "Цена сверх порога",
          v,
          eq +
            ". На последнем участке p₂·y/(xₘₐₓ − h) = " +
            q +
            "·" +
            fmt(y) +
            "/(" +
            fmt(end) +
            " − " +
            h +
            ")",
        );
      } else {
        text +=
          tag +
          " — " +
          (f
            ? "подключение за " + f + " включает " + h + " МБ, можно отказаться"
            : "первые " + h + " МБ по " + u) +
          ", сверх " +
          h +
          " МБ по " +
          v +
          ". ";
        add(
          tag + " · расходы при " + x + " МБ",
          c,
          eq +
            ". Подставь x₁ = " +
            x +
            ". Платим по новой ставке только за " +
            (x - h) +
            " МБ.",
        );
        add(
          tag + " · максимум x₂ при " + x + " МБ",
          (m - c) / q,
          "Остаток делим на цену. (" + m + " − " + c + ")/" + q,
        );
        if (t !== 3) {
          add(
            "Высота при x₁ = 0 с услугой",
            (m - f) / q,
            "До первой единицы вычти только плату за подключение. (" +
              m +
              " − " +
              f +
              ")/" +
              q,
          );
          add(
            "Излом границы",
            [h, y],
            "При x₁ = " + h + " остаток равен " + b + ", делим на " + q + ".",
          );
          add(
            "Максимум x₁",
            end,
            "После излома " +
              h +
              " + " +
              b +
              "/" +
              v +
              ". Интервалы от 0 до " +
              h +
              " и от " +
              h +
              " до " +
              fmt(end) +
              ". Наклоны " +
              fmt(-u / q) +
              " и " +
              fmt(-v / q) +
              ".",
          );
          if (f)
            add(
              "Максимум x₂ при отказе",
              m / q,
              "При x₁ = 0 плату можно исключить. " + m + "/" + q,
            );
        }
      }
    }
    if (t === 3) {
      const a = cost(x, ...(tariffs[0] as [number, number, number, number])),
        b = cost(x, ...(tariffs[1] as [number, number, number, number]));
      text += "При Б выбраны " + x + " МБ и максимум x₂. Переходим на А.";
      add(
        "Доступен ли прежний набор?",
        a <= b ? "Да" : "Нет",
        "Сравни расходы на интернет. " + a + " при А и " + b + " при Б.",
        ["Нет", "Да"],
      );
      add(
        "При строгом росте полезности по x₂ новый максимум…",
        a < b ? "Строго лучше" : "Не хуже",
        "Можно купить ещё " +
          fmt((b - a) / q) +
          " ед. x₂. Без строгой монотонности доступность старого выбора гарантирует лишь отсутствие ухудшения.",
        ["Строго хуже", "Не хуже", "Строго лучше"],
      );
    }
  } else if (g === 1) {
    const p = seed ? 1 + rand(3) : 1,
      q = seed ? 4 + rand(3) : 4,
      m = (seed ? 240 + 20 * rand(10) : 300) * (scale || 1);
    const a = seed ? 2 + rand(5) : 4,
      b = seed ? 1 + rand(4) : 2;
    let d: P = [m / p, 0],
      why = "",
      u = "",
      tie: P | undefined;
    if (t === 5) {
      ratio = a / b;
      map = "min";
      u = "min(" + a + "x₁, " + b + "x₂)";
      method = "Приравнять аргументы минимума";
      why =
        a +
        "x₁ = " +
        b +
        "x₂. Тогда x₁ = " +
        m +
        "/(" +
        p +
        " + " +
        q +
        "·" +
        a +
        "/" +
        b +
        "), x₂ = " +
        a +
        "x₁/" +
        b;
      d = [m / (p + q * ratio), (m * ratio) / (p + q * ratio)];
    } else if (t === 7 || t === 8) {
      const A =
          t === 7
            ? seed
              ? rand(12) + 1
              : 2
            : seed
              ? Math.ceil(m / (p + q)) + 10 + rand(50)
              : 80,
        B = t === 7 ? 1 : seed ? A + rand(20) : 80;
      goal = [A, B];
      map = "sat";
      u = "−(x₁ − " + A + ")² − (x₂ − " + B + ")²";
      method = "Проверить идеал и расстояние";
      d = project(m, p, q, A, B);
      const w = dot(goal, p, q);
      add("Стоимость идеального набора", w, p + "·" + A + " + " + q + "·" + B);
      why =
        w <= m
          ? "Идеал доступен. Оставь " +
            fmt(m - w) +
            " денег, любое отклонение снижает U."
          : "Вычти из " +
            pair(goal) +
            " вектор (" +
            p +
            "; " +
            q +
            ")·(" +
            w +
            " − " +
            m +
            ")/(" +
            p +
            "² + " +
            q +
            "²). Если координата отрицательна, бери конец отрезка на соответствующей оси. Концы " +
            pair([0, m / q]) +
            " и " +
            pair([m / p, 0]) +
            ".";
    } else {
      const A = t === 11 ? p : t === 6 ? (seed ? 1 + rand(4) : 2) : 1,
        B =
          t === 11
            ? q
            : t === 9
              ? -1
              : t === 10
                ? 0
                : t === 6 && seed && rand(2)
                  ? Math.floor((A * q) / p) + 1
                  : 1;
      ratio = A / B;
      map = "linear";
      u = A + "x₁ " + (B < 0 ? "− 1" : "+ " + B) + "x₂";
      method = "Сравнить полезность на рубль";
      const diff = A * q - B * p;
      if (diff < 0) d = [0, m / q];
      if (!diff) tie = [m / p, m / q];
      why =
        A +
        "/" +
        p +
        (diff > 0 ? " > " : diff < 0 ? " < " : " = ") +
        B +
        "/" +
        q +
        ". " +
        (tie
          ? "Подходит любая точка отрезка между " +
            pair([0, m / q]) +
            " и " +
            pair([m / p, 0]) +
            ". Например"
          : diff > 0
            ? "Всё на первое благо."
            : "Всё на второе благо.");
      add(
        "Где отдача выше?",
        diff > 0 ? "Первое" : diff < 0 ? "Второе" : "Одинакова",
        why,
        ["Первое", "Одинакова", "Второе"],
      );
    }
    text =
      "U = " +
      u +
      ". Доход " +
      m +
      ", цены " +
      pair([p, q]) +
      ". Найди оптимум.";
    formula = p + "x₁ + " + q + "x₂ ≤ " + m + ". " + why;
    reason = why;
    add(
      tie ? "Любой оптимальный набор" : "Оптимальный набор",
      d,
      why + " Бюджет " + p + "x₁ + " + q + "x₂ ≤ " + m + ".",
      undefined,
      tie,
    );
    budget(tie ? "Весь отрезок" : "Бюджет", m, p, q, d);
  } else if (g === 2 || g === 3) {
    const stock = g === 3,
      w = seed ? 15 + rand(40) : t === 15 ? 20 : 40;
    const p = seed ? 4 + rand(6) : [8, 4, 5, 8, 2][t - 12],
      q = seed ? 2 + rand(3) : [4, 2, 4, 4, 1][t - 12];
    const n =
      scale !== 0
        ? scale
        : t === 16
          ? p + (seed ? rand(4) + 1 : 2)
          : t === 13 || t === 14
            ? seed
              ? 1 + rand(2)
              : p - 3
            : p - 1;
    const m = stock
        ? w * (p + q)
        : seed
          ? 60 + rand(25) * 4
          : [120, 32, 48][t - 12],
      newM = stock ? w * (n + q) : m;
    const A = seed && t === 13 ? 3 : 2,
      B = seed && t === 13 ? q : 3;
    const a = seed ? 2 + rand(6) : 5,
      b = seed ? 2 + rand(5) : 4;
    const opt = (M: number, P: number): P =>
      t === 13
        ? A * q > B * P
          ? [M / P, 0]
          : [0, M / q]
        : t === 14
          ? [(M * b) / (P * b + a * q), (M * a) / (P * b + a * q)]
          : [M / (2 * P), M / (2 * q)];
    const old = opt(m, p),
      now = opt(newM, n),
      mc = dot(old, n, q),
      mid = t === 14 ? old : opt(mc, n),
      se = mid[0] - old[0],
      ie = now[0] - mid[0];
    const u =
      t === 13
        ? A + "x₁ + " + B + "x₂"
        : t === 14
          ? "min(" + a + "x₁, " + b + "x₂)"
          : t === 15
            ? "ln x₁ + ln x₂"
            : "x₁x₂";
    const rule =
      t === 13
        ? "Сравни " + A + "/p₁ и " + B + "/" + q + ", потрать всё на лидера."
        : t === 14
          ? "В изломе " +
            a +
            "x₁ = " +
            b +
            "x₂, поэтому x₁ = m/(p₁ + " +
            q +
            "·" +
            a +
            "/" +
            b +
            ")."
          : "Половина дохода на каждое благо. xᵢ = m/(2pᵢ).";
    method = stock
      ? "Переоценить запас"
      : t === 13
        ? "Сравнить отдачу при обеих ценах"
        : t === 14
          ? "Сохранить пропорцию в изломе"
          : "Разделить доход поровну и компенсировать";
    reason = (stock ? "Доход равен стоимости запаса. " : "") + rule;
    text =
      "U = " +
      u +
      ", " +
      (stock ? "запас ω = " + pair([w, w]) : "доход " + m) +
      ", цены " +
      pair([p, q]) +
      ". На первое благо вводят " +
      (n > p ? "налог " : "субсидию ") +
      fmt(Math.abs(n - p)) +
      " на единицу. Исследуй спрос на x₁.";
    formula =
      "p₁′ = " +
      n +
      ", m′ = " +
      newM +
      ", mᶜ = " +
      fmt(mc) +
      ". SE = " +
      fmt(se) +
      ", IE = " +
      fmt(ie) +
      ".";
    if (stock) add("Исходный доход", m, "p·ω = (" + p + " + " + q + ")·" + w);
    function substitute(M: number, P: number) {
      return (
        rule +
        " " +
        (t === 13
          ? A +
            "/" +
            P +
            " против " +
            B +
            "/" +
            q +
            ". Количество = " +
            exactNum(M) +
            "/" +
            (A * q > B * P ? P : q)
          : t === 14
            ? "x₁ = " +
              exactNum(M) +
              "/(" +
              P +
              " + " +
              q +
              "·" +
              a +
              "/" +
              b +
              "), x₂ = " +
              a +
              "x₁/" +
              b
            : "x₁ = (" +
              exactNum(M) +
              ")/(2·" +
              P +
              "), x₂ = (" +
              exactNum(M) +
              ")/(2·" +
              q +
              ")")
      );
    }
    add("Исходный набор x⁰", old, substitute(m, p));
    add("Новая цена p₁′", n, p + (n > p ? " + " : " − ") + Math.abs(n - p));
    if (stock)
      add(
        "Новый доход",
        newM,
        "Пересчитай запас по новым ценам. (" + n + " + " + q + ")·" + w,
      );
    add("Новый набор x¹", now, substitute(newM, n));
    add(
      "Компенсированный доход mᶜ",
      mc,
      "p′·x⁰ = " +
        n +
        "·" +
        exactNum(old[0]) +
        " + " +
        q +
        "·" +
        exactNum(old[1]),
    );
    add("Набор xᶜ", mid, substitute(mc, n));
    add(
      "Замещение SE",
      se,
      "x₁ᶜ − x₁⁰ = " +
        exactNum(mid[0]) +
        " − " +
        exactNum(old[0]) +
        (t === 14
          ? ". Старый излом по-прежнему оптимален при компенсации."
          : ""),
    );
    add(
      stock ? "Доход с переоценкой IE" : "Доход IE",
      ie,
      "x₁¹ − x₁ᶜ = " + exactNum(now[0]) + " − " + exactNum(mid[0]),
    );
    add(
      "Общее изменение Δx₁",
      now[0] - old[0],
      "SE + IE = " + exactNum(se) + " + (" + exactNum(ie) + ")",
    );
    if (t === 12 && n < p)
      add(
        "При снижении цены полезность…",
        "Растёт",
        "Старый набор доступен с остатком. Для произведения при положительных количествах можно строго улучшить выбор.",
        ["Падает", "Растёт", "Не меняется"],
      );
    if (stock) {
      add(
        "Чистый спрос на первое благо после изменения",
        now[0] - w,
        fmt(now[0]) + " − " + w + ". Минус означает продажу.",
      );
      add(
        "Вклад переоценки в спрос",
        (newM - m) / (2 * n),
        "При новой цене сравни два дохода. (" +
          newM +
          " − " +
          m +
          ")/(2·" +
          n +
          "). Обычный IE = " +
          exactNum((m - mc) / (2 * n)) +
          ".",
      );
      add(
        "Благосостояние",
        now[0] * now[1] > old[0] * old[1]
          ? "Выше"
          : now[0] * now[1] < old[0] * old[1]
            ? "Ниже"
            : "То же",
        "Сравни произведения (логарифм возрастает). " +
          fmt(old[0] * old[1]) +
          " → " +
          fmt(now[0] * now[1]) +
          ".",
        ["Ниже", "То же", "Выше"],
      );
    }
    if (t === 13 && A * q === B * n) {
      const tie: P = [newM / n, newM / q];
      const mTie: P = [mc / n, mc / q];
      steps.find((s) => s.name === "Новый набор x¹")!.tie = tie;
      steps.find((s) => s.name === "Набор xᶜ")!.tie = mTie;
      formula +=
        " Отдачи равны. Все точки новой границы оптимальны. Ниже показан выбор второго блага.";
    }
    add(
      "Что сохраняет компенсация?",
      "Доступность x⁰",
      "Старый набор лежит на новой компенсированной прямой. Полезность может измениться.",
      ["Полезность", "Доступность x⁰", "Денежный доход"],
    );
    budget("Было", m, p, q, old, stock ? [[w, w]] : []);
    budget("Компенсация", mc, n, q, mid);
    budget("Стало", newM, n, q, now);
  } else {
    const a = seed ? 100 + rand(30) * 10 : t === 17 ? 110 : 300,
      b = seed ? 100 + rand(40) * 10 : t === 18 ? 440 : 220,
      R = 1 + (scale === 0 ? (seed ? 5 + rand(21) : 10) : scale) / 100,
      M = a + b / R;
    const x = t === 17 ? (M * R) / (5 + R) : t === 18 ? M / 2 : M,
      y = t === 17 ? 5 * x : t === 18 ? (M * R) / 2 : 0,
      s = Math.abs(a - x) < 1e-9 ? 0 : a - x;
    method =
      t === 17
        ? "Приравнять c₁ и c₂/5"
        : t === 18
          ? "Разделить приведённый доход пополам"
          : "Сравнить MRS и 1 + r";
    reason =
      t === 17
        ? "В изломе c₂ = 5c₁."
        : t === 18
          ? "При произведении c₂/c₁ = 1 + r."
          : "2 > " + fmt(R) + ", выгоднее текущее потребление.";
    text =
      "Доходы " +
      pair([a, b]) +
      ", ставка займа и сбережений " +
      fmt((R - 1) * 100) +
      "%. U = " +
      ["min(c₁, c₂/5)", "c₁c₂", "2c₁ + c₂"][t - 17] +
      ".";
    formula =
      "c₁ + c₂/" +
      fmt(R) +
      " = " +
      a +
      " + " +
      b +
      "/" +
      fmt(R) +
      ". Наклон −" +
      fmt(R);
    add("Приведённый доход", M, formula);
    add(
      "Потребление (c₁, c₂)",
      [x, y],
      reason +
        " " +
        formula +
        ". c₁ = " +
        exactNum(M) +
        (t === 17
          ? "·" + fmt(R) + "/(" + fmt(R) + " + 5)"
          : t === 18
            ? "/2"
            : ""),
    );
    add("Сбережения s", s, "m₁ − c₁ = " + a + " − " + exactNum(x));
    add(
      "Положение",
      Math.abs(s) < 1e-8 ? "Баланс" : s > 0 ? "Кредитор" : "Заёмщик",
      "Положительные сбережения означают выдачу кредита, отрицательные — заём.",
      ["Кредитор", "Баланс", "Заёмщик"],
    );
    budget("Бюджет", M, 1, 1 / R, [x, y], [[a, b]]);
  }
  if (level === 1) {
    const direct = t === 7 || t === 8 ? 0 : t === 6 || t === 11 ? 1 : 0;
    const one = steps[direct];
    steps.splice(0, steps.length, one);
  }
  if (level === 3)
    steps.unshift({
      name: "Определи метод",
      values: [method],
      why: reason,
      opts: [
        method,
        ...[
          "Сравнить отдачу при обеих ценах",
          "Переоценить запас",
          "Разбить расходы по порогу",
          "Проверить идеал и расстояние",
          "Приравнять c₁ и c₂/5",
        ]
          .filter((v) => v !== method)
          .slice(0, 3),
      ].sort(),
    });
  return {
    domain: undefined as P | undefined,
    t,
    g,
    text,
    steps,
    lines,
    formula,
    map,
    goal,
    ratio,
    method,
    reason,
  };
}
export type Problem = ReturnType<typeof make>;
function exactNum(x: number) {
  return exact(x).split(" ≈")[0];
}
