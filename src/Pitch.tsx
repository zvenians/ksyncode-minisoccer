import { useEffect, useState, useRef } from "react";
import { range, format, field } from "./game";
type Point = [number, number, number?];
function render(
  canvas: HTMLCanvasElement,
  court: number,
  attack: boolean,
  yaw: number,
  tilt: number,
  night: boolean,
  t: number,
) {
  const ctx = canvas.getContext("2d")!,
    w = canvas.clientWidth,
    h = canvas.clientHeight,
    r = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * r) ||
    canvas.height !== Math.round(h * r)
  ) {
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
  }
  ctx.setTransform(r, 0, 0, r, 0, 0);
  const L = court === 1 ? 25 : 30,
    W = L - 10,
    a = (yaw * Math.PI) / 180,
    b = (tilt * Math.PI) / 180;
  const k =
    Math.min(
      w / (2 * Math.hypot(L + 3, W + 3)),
      h / (2 * Math.hypot(L + 3, W + 3) * Math.sin(b) + 10),
    ) * 0.95;
  function project([x, y, z = 0]: Point): [number, number] {
    const depth = x * Math.sin(a) + y * Math.cos(a);
    const scale = (k * 200) / (200 - depth * Math.cos(b) - z * Math.sin(b));
    return [
      w / 2 + scale * (x * Math.cos(a) - y * Math.sin(a)),
      h * 0.52 + scale * (depth * Math.sin(b) - z * Math.cos(b)),
    ];
  }
  function path(points: Point[], fill: string, stroke = "", width = 1) {
    ctx.beginPath();
    points.forEach((p, i) => {
      const xy = project(p);
      if (i) ctx.lineTo(...xy);
      else ctx.moveTo(...xy);
    });
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  const line = (p: Point[], color = "#ffffffcc", size = 1.4) =>
    path(p, "", color, size);
  const box = (x: number, y: number, l: number, m: number, z = 0): Point[] => [
    [x, y, z],
    [l, y, z],
    [l, m, z],
    [x, m, z],
    [x, y, z],
  ];
  const circle = (x: number, y: number, radius: number): Point[] =>
    range(65).map((i) => [
      x + Math.cos((i * Math.PI) / 32) * radius,
      y + Math.sin((i * Math.PI) / 32) * radius,
    ]);
  ctx.fillStyle = night ? "#111c1d" : "#cedbd1";
  ctx.fillRect(0, 0, w, h);
  path(box(-L - 2, -W - 2, L + 3, W + 3, -1), "#071e2366");
  for (let z = -1; z < 0; z += 0.2)
    path(box(-L - 2, -W - 2, L + 2, W + 2, z), "#20362e");
  path(box(-L - 2, -W - 2, L + 2, W + 2), night ? "#184939" : "#368151");
  for (let i = 0; i < 12; i++) {
    const x = -L + (i * L) / 6;
    path(
      box(x, -W, x + L / 6 + 0.06, W),
      (night ? ["#206345", "#246f4b"] : ["#409555", "#49a45a"])[i % 2],
    );
  }
  line(box(-L, -W, L, W));
  line([
    [0, -W],
    [0, W],
  ]);
  line(circle(0, 0, 4.5));
  path(circle(0, 0, 0.26), "white");
  for (const s of [-1, 1]) {
    const x = L * s;
    line(box(x, -9, x - 8 * s, 9));
    line(box(x, -4, x - 3 * s, 4));
    for (let i = -3; i <= 3; i += 0.5)
      line(
        [
          [x, i, 2.3],
          [x + 1.6 * s, i, 2.3],
          [x + 1.6 * s, i],
        ],
        "#fffa",
        0.65,
      );
    for (let z = 0; z < 2.4; z += 0.4)
      line(
        [
          [x, -3, z],
          [x + 1.6 * s, -3, z],
          [x + 1.6 * s, 3, z],
          [x, 3, z],
        ],
        "#fffa",
        0.6,
      );
    line(
      [
        [x, -3],
        [x, -3, 2.3],
        [x, 3, 2.3],
        [x, 3],
      ],
      "white",
      2.5,
    );
    for (const side of [-1, 1]) {
      const m = (W + 1.6) * side,
        n = x * 0.82;
      line(
        [
          [n, m],
          [n, m, 7],
        ],
        "#35474a",
        2,
      );
      line(
        [
          [n - 1.4, m, 7],
          [n + 1.4, m, 7],
        ],
        "#1b302f",
        6,
      );
      ctx.shadowBlur = night ? 16 : 0;
      ctx.shadowColor = "white";
      line(
        [
          [n - 1.3, m, 7],
          [n + 1.3, m, 7],
        ],
        "white",
        4,
      );
      ctx.shadowBlur = 0;
    }
  }
  const teams: Point[][] = [];
  for (const s of [-1, 1]) {
    const team: Point[] = [[s * (L - 2), 0]];
    const rows =
      court === 1
        ? attack
          ? [2, 2, 2]
          : [3, 2, 1]
        : attack
          ? [2, 3, 2]
          : [3, 3, 1];
    rows.forEach((n, i) =>
      range(n).forEach((j) =>
        team.push([
          s * L * (0.68 - i * 0.29),
          W * 1.65 * ((j + 0.5) / n - 0.5),
        ]),
      ),
    );
    teams.push(team);
    for (const [x, y] of team) {
      path(circle(x + 0.4, y + 0.5, 1.1), "#0005");
      const [u, v] = project([x, y, 1]);
      ctx.beginPath();
      ctx.arc(u, v, Math.max(4, k * 0.82), 0, Math.PI * 2);
      ctx.fillStyle = s < 0 ? "#ff4228" : "#121719";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  const team = teams[0],
    route = [team[0], team[2], team.at(-3)!, team.at(-1)!, [L, 0] as Point];
  const i = Math.min(Math.floor(t), 3),
    f = t - i;
  line(route, "#ffe391", 1.5);
  const [x, y] = project(
    [0, 1]
      .map((j) => route[i][j]! * (1 - f) + route[i + 1][j]! * f)
      .concat(Math.sin(f * Math.PI) * 3 + 0.6) as Point,
  );
  ctx.fillStyle = "#ffeb77";
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#111";
  ctx.stroke();
}
export default function Pitch({
  court,
  choose,
}: {
  court: number;
  choose: (n: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    drag = useRef(0);
  const [yaw, rotate] = useState(-18),
    [tilt, setTilt] = useState(44),
    [attack, setAttack] = useState(false),
    [night, setNight] = useState(true),
    [run, start] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    let frame = 0;
    const t0 = performance.now();
    function draw() {
      const t = run ? Math.min(4, (performance.now() - t0) / 950) : 0;
      render(el, court, attack, yaw, tilt, night, t);
      if (t < 4 && run) frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      draw();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [court, yaw, tilt, attack, night, run]);
  return (
    <section id="taktik">
      <div>
        <small>SIMULASI 3D</small>
        <h2>ATUR TAKTIK</h2>
        <div className="row">
          {[1, 2].map((c) => (
            <button
              key={c}
              aria-pressed={court === c}
              onClick={() => choose(c)}
            >
              {field(c)}
            </button>
          ))}
        </div>
        <p>{format(court)}</p>
        <label>
          Formasi kedua tim
          <select
            value={+attack}
            onChange={(e) => setAttack(!!+e.target.value)}
          >
            <option value="0">
              {court === 1 ? "3–2–1" : "3–3–1"} · Bertahan
            </option>
            <option value="1">
              {court === 1 ? "2–2–2" : "2–3–2"} · Menyerang
            </option>
          </select>
        </label>
        <label>
          Putar lapangan
          <input
            type="range"
            min="-180"
            max="180"
            value={yaw}
            onChange={(e) => rotate(+e.target.value)}
          />
        </label>
        <label>
          Sudut kamera
          <input
            type="range"
            min="15"
            max="90"
            value={tilt}
            onChange={(e) => setTilt(+e.target.value)}
          />
        </label>
        <div className="row">
          <button onClick={() => setNight(!night)}>
            {night ? "Mode siang" : "Mode malam"}
          </button>
          <button className="hot" onClick={() => start(run + 1)}>
            Putar umpan
          </button>
        </div>
      </div>
      <div>
        <canvas
          ref={ref}
          onPointerDown={(e) => {
            drag.current = e.clientX - yaw;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              rotate(
                Math.round(((e.clientX - drag.current + 540) % 360) - 180),
              );
          }}
          aria-label="Simulasi lapangan dengan posisi pemain, gawang, dan jalur umpan tim merah"
        />
        <div className="bar">
          <span>Geser untuk memutar</span>
          <a href="#jadwal">Cek jam main ↑</a>
        </div>
      </div>
    </section>
  );
}
