import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  House,
  Layers,
  Shuffle,
  Clock3,
  CircleHelp,
  ChartNoAxesColumn,
  BookOpen,
  ArrowRight,
  ChevronRight,
  Bookmark,
  Menu,
  X,
  Sun,
  Moon,
  GraduationCap,
} from "lucide-react";
import "katex/dist/katex.min.css";
import "./style.css";
import {
  make,
  types,
  groups,
  group,
  list,
  letters,
  spec,
  pages,
} from "./lib/model";
import { go, save, useStore, start, fresh, readiness } from "./state/store";
import { Exam, Results, Timer } from "./modes/Exam";
import { Generator, Practice } from "./modes/Practice";
import { questions, focus } from "./data/course";
import { Flashcard, BoxHistogram } from "./components/Flashcard";
import {
  boxHistogram,
  pickNext,
  boxOf,
  review,
  countLearned,
} from "./lib/leitner";
const modes = [
    "Вопросы",
    "Карточки",
    "Генератор",
    "Пробный зачёт",
    "Мои ошибки",
    "Прогресс",
  ],
  icons = [CircleHelp, Layers, Shuffle, Clock3, Bookmark, ChartNoAxesColumn];
const deckItems = [
  ...questions,
  ...focus.map(([q, a, , why]) => ({ q, a: a + ". " + why })),
];
const ids = deckItems.map((_, i) => String(i));
function section(g: number) {
  start(spec(list(g)[0]));
}
function Sketch() {
  return (
    <svg className="sketch" viewBox="0 0 380 196" aria-hidden="true">
      <defs>
        <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M26 0H0V26" stroke="#a1b7ff" opacity=".19" fill="none" />
        </pattern>
        <linearGradient id="shade" x2="0" y2="1">
          <stop stopColor="#639dff" stopOpacity=".32" />
          <stop offset="1" stopColor="#639dff" stopOpacity=".03" />
        </linearGradient>
      </defs>
      <rect width="380" height="196" fill="url(#grid)" />
      <path d="M61 32L321 162H61Z" fill="url(#shade)" />
      <g fill="none" strokeWidth="1.3">
        <path
          d="M61 14V162H356M56 21L61 14L66 21M349 157L356 162L349 167"
          stroke="#b3c8ff"
        />
        <path d="M61 97H191V162" stroke="#a9cdff" strokeDasharray="4 4" />
        <path d="M61 32L321 162" stroke="#77bcff" strokeWidth="2.6" />
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={Array.from({ length: 100 }, (_, k) => {
              const a = (8450 + i * 3000 - 3000) / 148;
              const b = a + ((286 - a) * k) / 99;
              return (
                (k ? "L" : "M") + (61 + b) + " " + (162 - (5450 + i * 3000) / b)
              );
            }).join(" ")}
            stroke={i === 1 ? "#c2a4ff" : "#948bff"}
            opacity={i === 1 ? 1 : 0.53}
            strokeWidth="2.3"
          />
        ))}
      </g>
      <circle cx="191" cy="97" r="13" fill="#85bcff40" />
      <circle
        cx="191"
        cy="97"
        r="5"
        fill="#fff"
        stroke="#7cbaff"
        strokeWidth="2"
      />
      <g fontSize="16" fill="#d1dcff" fontStyle="italic">
        <text x="35" y="22">
          x₂
        </text>
        <text x="346" y="182">
          x₁
        </text>
        <text x="199" y="83">
          E
        </text>
      </g>
    </svg>
  );
}
function Home({ progress = false }) {
  const { wins, work: w, views, deck, history } = useStore(),
    due = ids.length - countLearned(ids, deck),
    g = group(w.s.t),
    pct = groups.map((_, i) => readiness(wins, i)),
    weak = pct.indexOf(Math.min(...pct)),
    next = list(weak).find((t) => !wins.includes(t)) ?? 0;
  return (
    <>
      {!progress && (
        <div className="hero">
          <Sketch />
          <div>
            <small>
              РАЗДЕЛ {letters[g]}　 /　{" "}
              {w.s.seed ? "ВАРИАНТ № " + w.s.seed : "КОНСПЕКТ"}
            </small>
            <h2>{groups[g]}</h2>
            <p>
              {types[w.s.t]} ·{" "}
              {w.done
                ? "Завершено"
                : w.whole
                  ? "Целиком"
                  : "Шаг " + (w.at + 1) + " из " + make(w.s).steps.length}
            </p>
            <button className="primary" onClick={() => go("Раздел")}>
              Продолжить <ArrowRight />
            </button>
          </div>
        </div>
      )}
      <div className="columns">
        <div>
          <h2>Готовность по разделам</h2>
          <div className="panel sections">
            {groups.map((s, i) => (
              <button key={i} onClick={() => section(i)}>
                <span className="letter">{letters[i]}</span>
                <span className="grow">
                  <span className="between row">
                    {s}
                    <small>{pct[i]}%</small>
                  </span>
                  <progress max="100" value={pct[i]} />
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2>Повторение</h2>
          <div className="panel">
            <div className="row">
              <Layers className="violet" />
              <b>Карточки</b>
            </div>
            <h2>
              {due} из {ids.length}
            </h2>
            <p>До пятой коробки</p>
            <button className="active full" onClick={() => go("Карточки")}>
              Повторить <ArrowRight />
            </button>
          </div>
          <div className="panel">
            <div className="row">
              <GraduationCap className="blue" />
              <b>Пробный зачёт</b>
            </div>
            <p>5 задач и 2 устных вопроса</p>
            <button className="full" onClick={() => go("Пробный зачёт")}>
              Открыть зачёт
            </button>
          </div>
        </div>
      </div>
      {progress && (
        <div className="panel">
          <h2>
            Самостоятельно · {wins.length} из {types.length} типов
          </h2>
          <p>
            Процент показывает долю типов, решённых полностью без подсказок.
            Разминки и просмотр решений не засчитываются. Открыто разборов —{" "}
            {views}.
          </p>
          <p>
            {wins.length < 20
              ? "Больше всего практики нужно в разделе «" + groups[weak] + "»."
              : "Все типы освоены."}
          </p>
          <button
            className="primary"
            onClick={() => start(spec(next, fresh()))}
          >
            Закрепить · {types[next]}
          </button>{" "}
          {history.length > 0 && (
            <button onClick={() => go("Итоги")}>История зачётов</button>
          )}
        </div>
      )}
      <h2>Темы курса</h2>
      <div className="topics">
        {groups.map((s, i) => (
          <div key={i} className="panel">
            <b>
              {letters[i]} · {s}
            </b>
            {list(i).map((t) => (
              <button
                key={t}
                onClick={() => start(spec(t, pages[t] ? 0 : fresh()))}
              >
                {wins.includes(t) ? "✓ " : ""}
                {types[t]}
                <ChevronRight />
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
function Cards() {
  const { deck } = useStore(),
    [id, set] = useState(() => pickNext(ids, deck, Math.random)!),
    [flip, F] = useState(false),
    a = deckItems[+id];
  return (
    <>
      <div className="panel">
        <Flashcard
          front={a.q}
          back={a.a}
          revealLabel="Показать ответ"
          box={boxOf(deck, id)}
          flipped={flip}
          onFlip={() => F(true)}
          onAnswer={(ok) => {
            const d = review(deck, id, ok);
            save({ deck: d });
            set(pickNext(ids, d, Math.random, id)!);
            F(false);
          }}
        />
      </div>
      <div className="panel">
        <b>Пять коробок Лейтнера</b>
        <p>
          Знакомые вопросы появляются реже. Ошибка возвращает карточку в первую
          коробку.
        </p>
        <BoxHistogram hist={boxHistogram(ids, deck)} />
      </div>
    </>
  );
}
function Oral() {
  const { oral } = useStore();
  return (
    <>
      <p>Тренировочные вопросы. Ответь вслух и сверься с эталоном.</p>
      {questions.map(({ q, a, g }, i) => (
        <details className="panel" key={i}>
          <summary>
            {letters[g]} · {q}{" "}
            {oral[i] === undefined ? "" : oral[i] ? "✓" : "↻"}
          </summary>
          <p>{a}</p>
          <div className="row">
            {["Повторить", "Знаю"].map((s, j) => (
              <button
                key={j}
                onClick={() => save({ oral: { ...oral, [i]: !!j } })}
              >
                {s}
              </button>
            ))}
          </div>
        </details>
      ))}
    </>
  );
}
function Errors() {
  const { errors } = useStore();
  return errors.length ? (
    <>
      {errors.map(({ s, answer, i }, k) => {
        const p = make(s);
        return (
          <div key={k} className="panel">
            <b>
              {types[s.t]} · {s.seed ? "№ " + s.seed : "Конспект"}
            </b>
            <p>{p.text}</p>
            <p className="bad">
              {p.steps[i].name} · {answer}
            </p>
            <div className="row">
              <button onClick={() => start(s)}>Повторить</button>
              <button onClick={() => start(spec(s.t, fresh(), s.level))}>
                Похожая задача
              </button>
            </div>
          </div>
        );
      })}
    </>
  ) : (
    <div className="panel">
      Пока ошибок нет. Здесь появятся условия и шаги, которые стоит повторить.
    </div>
  );
}
function App() {
  const { page, theme, work: w, exam } = useStore(),
    [open, O] = useState(false),
    dark = theme === "dark",
    home = page === "Главная",
    sec = page === "Раздел",
    blind = sec && w.s.level === 3 && !w.done && !w.reveal,
    g = group(w.s.t);
  const title = home
    ? "Микроэкономика"
    : sec
      ? blind
        ? "Определи метод"
        : groups[g]
      : page;
  function nav(s: string) {
    O(false);
    go(s);
  }
  return (
    <>
      {open && <div className="scrim" onClick={() => O(false)} />}
      <aside className={open ? "open" : ""}>
        <button className="brand" onClick={() => nav("Главная")}>
          <strong>U</strong>
          <span>
            Микроэкономика<small>Зачёт</small>
          </span>
        </button>
        <button
          className={home ? "selected" : ""}
          onClick={() => nav("Главная")}
        >
          <House />
          Главная
        </button>
        <h4>Разделы</h4>
        {groups.map((s, i) => (
          <button
            key={i}
            className={sec && !blind && g === i ? "selected" : ""}
            onClick={() => {
              O(false);
              section(i);
            }}
          >
            <b>{letters[i]}</b>
            {s}
          </button>
        ))}
        <h4>Подготовка</h4>
        {modes.map((s, i) => {
          const Icon = icons[i];
          return (
            <button
              key={i}
              className={s === page ? "selected" : ""}
              onClick={() => nav(s)}
            >
              <Icon />
              {s}
            </button>
          );
        })}
        <button
          className="theme"
          onClick={() => save({ theme: dark ? "light" : "dark" })}
        >
          {dark ? <Sun /> : <Moon />}
          {dark ? "Светлая" : "Тёмная"} тема
        </button>
      </aside>
      <main>
        <header>
          <button className="mobile" aria-label="Меню" onClick={() => O(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <div className="row crumb">
            <BookOpen />
            {home ? "Подготовка к зачёту" : sec ? "Практикум" : "Подготовка"}
          </div>
          <Timer />
        </header>
        <h1>{title}</h1>
        {exam && page !== "Пробный зачёт" ? (
          <div className="panel">
            <p>Идёт зачёт. Учебник и разборы откроются после сдачи.</p>
            <button onClick={() => nav("Пробный зачёт")}>
              Продолжить зачёт
            </button>
          </div>
        ) : home ? (
          <Home />
        ) : sec ? (
          <Practice />
        ) : page === "Итоги" ? (
          <Results />
        ) : (
          [
            <Oral />,
            <Cards />,
            <Generator />,
            <Exam />,
            <Errors />,
            <Home progress />,
          ][modes.indexOf(page)]
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
