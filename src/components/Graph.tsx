import { useState, useId } from "react";
import { fmt, pair, parse, type P, type Problem } from "../lib/model";
const colors = ["var(--accent)", "var(--warn)", "var(--ok)"];
export function Graph({
  p,
  hidden = false,
  pick,
  mark,
  draft,
}: {
  p: Problem;
  hidden?: boolean;
  pick?: (x: string, y: string) => void;
  mark?: P;
  draft?: P[];
}) {
  const [off, set] = useState<number[]>([]),
    [points, toggle] = useState(true),
    [phase, show] = useState(2);
  const clip = useId();
  const lines = p.lines,
    seq = lines.length === 3,
    reverse = p.t === 4;
  const all = lines.flatMap((l) => l.path.concat(l.dots));
  const max = (i: number) =>
    Math.ceil(Math.max(...all.map((a) => a[i])) * 1.12);
  // Fixed domains for the lesson sliders keep the pivot on screen.
  const X = p.domain?.[0] ?? max(0),
    Y = p.domain?.[1] ?? max(1),
    x = (a: number) => 48 + (360 * a) / X,
    y = (b: number) => 244 - (214 * b) / Y;
  const pointsOf = (path: P[]) =>
    path.map(([a, b]) => x(a) + "," + y(b)).join(" ");
  const base = lines[0].dots[0],
    time = p.g === 4;
  function curve(k: number): P[] {
    if (p.map === "min")
      return [
        [k * base[0], Y],
        [k * base[0], k * base[1]],
        [X, k * base[1]],
      ];
    if (p.map === "sat")
      return Array.from({ length: 121 }, (_, i) => [
        p.goal[0] + Math.cos((i * Math.PI) / 60) * k * Y * 0.25,
        p.goal[1] + Math.sin((i * Math.PI) / 60) * k * Y * 0.25,
      ]);
    if (!Number.isFinite(p.ratio))
      return [
        [X * k * 0.6, 0],
        [X * k * 0.6, Y],
      ];
    const b = p.ratio < 0 ? -Y * k : (base[1] + p.ratio * base[0]) * k;
    return [
      [0, b],
      [X, b - X * p.ratio],
    ];
  }
  const showAnswer = !hidden || reverse;
  return (
    <div className="graph">
      {seq && !hidden && (
        <div className="row">
          {lines.map((l, i) => (
            <button
              key={i}
              className={phase === i ? "active" : ""}
              onClick={() => show(i)}
            >
              {i + 1}. {l.label}
            </button>
          ))}
        </div>
      )}
      <svg
        viewBox="0 0 440 280"
        style={{ cursor: pick ? "crosshair" : "default" }}
        aria-label="Координатная плоскость"
        onClick={(e) => {
          if (!pick) return;
          const svg = e.currentTarget,
            pt = svg.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          const a = pt.matrixTransform(svg.getScreenCTM()!.inverse());
          pick(
            fmt(Math.max(0, ((a.x - 48) * X) / 360)),
            fmt(Math.max(0, ((244 - a.y) * Y) / 214)),
          );
        }}
      >
        <defs>
          <clipPath id={clip}>
            <rect x="48" y="30" width="360" height="214" />
          </clipPath>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path
              stroke={i ? "var(--border)" : "currentColor"}
              d={
                "M" + x((i * X) / 4) + " 30V244 M48 " + y((i * Y) / 4) + "H408"
              }
            />
            <text x={x((i * X) / 4)} y="264" textAnchor="middle">
              {fmt((i * X) / 4)}
            </text>
            {i > 0 && (
              <text x="42" y={y((i * Y) / 4) + 4} textAnchor="end">
                {fmt((i * Y) / 4)}
              </text>
            )}
          </g>
        ))}
        <text x="39" y="19">
          {time ? "c₂" : "x₂"}
        </text>
        <text x="415" y="248">
          {time ? "c₁" : "x₁"}
        </text>
        {p.map && !hidden && !off.includes(4) && (
          <g clipPath={"url(#" + clip + ")"}>
            {[0.3, 0.65, 1, 1.4].map((k) => (
              <polyline
                key={k}
                points={pointsOf(curve(k))}
                stroke="var(--accent-2)"
                opacity={k === 1 ? 1 : 0.64}
                strokeWidth="2"
                fill="none"
              />
            ))}
            <text
              x={p.map === "sat" ? x(p.goal[0]) + 4 : 245}
              y={p.map === "sat" ? y(p.goal[1]) - 7 : 62}
              style={{ fill: "var(--text)", fontSize: 19 }}
            >
              {p.map === "sat"
                ? "↙ U"
                : p.t === 9
                  ? "U ↘"
                  : p.t === 10
                    ? "U →"
                    : "U ↗"}
            </text>
          </g>
        )}
        {p.map === "sat" && !hidden && (
          <circle
            cx={x(p.goal[0])}
            cy={y(p.goal[1])}
            r="3"
            fill="var(--accent-2)"
          />
        )}
        {lines.map(
          (l, i) =>
            i <= phase &&
            !off.includes(i) &&
            showAnswer && (
              <g key={i}>
                {l.fill && (
                  <polygon
                    points={"48,244 " + pointsOf(l.path)}
                    fill={colors[i]}
                    opacity=".11"
                  />
                )}
                <polyline
                  fill="none"
                  stroke={colors[i]}
                  strokeWidth="2.6"
                  strokeDasharray={i === 1 ? "7 4" : ""}
                  points={pointsOf(l.path)}
                />
                {points &&
                  l.dots.map(([a, b], j) => (
                    <g key={j}>
                      <circle
                        cx={x(a)}
                        cy={y(b)}
                        r={seq ? 7 - i * 1.7 : 4}
                        fill="var(--card)"
                        stroke={colors[i]}
                        strokeWidth="2.5"
                      />
                      {j === 1 && p.g >= 3 && (
                        <text x={x(a) + 6} y={y(b) - 7}>
                          {time ? "m" : "ω"}
                        </text>
                      )}
                    </g>
                  ))}
              </g>
            ),
        )}
        {draft && (
          <g>
            <polyline
              points={pointsOf(draft)}
              stroke="var(--warn)"
              fill="none"
              strokeDasharray="5 4"
              strokeWidth="2"
            />
            {draft.map(([a, b], i) => (
              <circle key={i} cx={x(a)} cy={y(b)} r="4" fill="var(--warn)" />
            ))}
          </g>
        )}
        {mark && mark.every(Number.isFinite) && (
          <circle cx={x(mark[0])} cy={y(mark[1])} r="5" fill="var(--warn)" />
        )}
      </svg>
      {showAnswer && (
        <>
          <div className="row">
            {lines.map((l, i) => (
              <button
                key={i}
                disabled={i > phase}
                className={off.includes(i) ? "" : "active"}
                onClick={() =>
                  set(
                    off.includes(i) ? off.filter((a) => a !== i) : [...off, i],
                  )
                }
              >
                <b style={{ color: colors[i] }}>●</b> {l.label}
              </button>
            ))}
            {p.map && (
              <button
                className={off.includes(4) ? "" : "active"}
                onClick={() =>
                  set(
                    off.includes(4) ? off.filter((a) => a !== 4) : [...off, 4],
                  )
                }
              >
                Кривые U
              </button>
            )}
            <button
              className={points ? "active" : ""}
              onClick={() => toggle(!points)}
            >
              Точки
            </button>
          </div>
          {points &&
            lines.map(
              (l, i) =>
                i <= phase &&
                !off.includes(i) && (
                  <p key={i} style={{ color: colors[i] }}>
                    {l.label} · {l.dots.map(pair).join("  ·  ")}
                  </p>
                ),
            )}
          {p.map === "sat" && (
            <p>
              Полезность растёт к идеалу {pair(p.goal)}. Масштабы осей
              различаются.
            </p>
          )}
          {p.g >= 3 && points && (
            <small>
              Вторая точка первой линии — {time ? "доходы m" : "запас ω"}.
            </small>
          )}
        </>
      )}
      {pick && <small>Коснись плоскости и уточни координаты в полях.</small>}
    </div>
  );
}

export function Drawing({ p }: { p: Problem }) {
  const [line, L] = useState(0),
    [active, A] = useState(0),
    [v, V] = useState<string[][]>([]),
    [graded, G] = useState(false);
  const l = p.lines[line],
    points = l.path.map((_, i) => [parse(v[i]?.[0]), parse(v[i]?.[1])] as P);
  function change(i: number, x: string, y: string) {
    const n = v.slice();
    n[i] = [x, y];
    V(n);
    G(false);
  }
  return (
    <details className="panel">
      <summary>Практикум · построй бюджетную границу</summary>
      <p>
        Слева направо отметь пересечения с осями{" "}
        {l.path.length === 3 ? "и излом между ними" : ""}. Выбери точку, коснись
        графика и уточни числа до сотых. При платном подключении построй границу
        с услугой.
      </p>
      {p.lines.length > 1 && (
        <div className="row">
          {p.lines.map((a, i) => (
            <button
              key={i}
              className={i === line ? "active" : ""}
              onClick={() => {
                L(i);
                V([]);
                A(0);
                G(false);
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
      <Graph
        key={line}
        p={p}
        hidden
        draft={points.filter((a) => a.every(Number.isFinite))}
        pick={(x, y) => change(active, x, y)}
      />
      {l.path.map((target, i) => (
        <div className="row field" key={i}>
          <button className={i === active ? "active" : ""} onClick={() => A(i)}>
            № {i + 1}
          </button>
          {target.map((n, j) => (
            <input
              key={j}
              placeholder={(p.g === 4 ? "c" : "x") + (j + 1)}
              aria-label={"Точка " + (i + 1) + " координата " + (j + 1)}
              className={
                graded
                  ? Math.abs(points[i][j] - n) <= 0.005000001
                    ? "right"
                    : "wrong"
                  : ""
              }
              value={v[i]?.[j] || ""}
              onFocus={() => A(i)}
              onChange={(e) =>
                change(
                  i,
                  j ? v[i]?.[0] || "" : e.target.value,
                  j ? e.target.value : v[i]?.[1] || "",
                )
              }
            />
          ))}
        </div>
      ))}
      <button onClick={() => G(true)}>Проверить построение</button>
      {graded &&
        (l.path.every((a, i) =>
          a.every((n, j) => Math.abs(points[i][j] - n) <= 0.005000001),
        ) ? (
          <p className="ok">Граница построена верно.</p>
        ) : (
          <p className="bad">
            Проверь выделенные координаты. На оси одно из количеств равно нулю.
          </p>
        ))}
    </details>
  );
}
