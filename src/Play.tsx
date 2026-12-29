import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Swipe } from "./Swipe";
import { Eye, EyeOff, X, Trophy, Check } from "lucide-react";
import { useGame } from "./config";
import { winner, type Agent } from "./engine";
import { tally } from "./votes";
import { results } from "./stats";
import { clean } from "./words";
import { Avatar, Stats } from "./ui";
import { effect } from "./effects";
type Match = {
  id: string;
  team: Agent[];
  cat: string;
  a: string;
  b: string;
  hint: string;
  first: number;
};
function Clock({ seconds }: { seconds: number }) {
  const [left, set] = useState(seconds);
  useEffect(() => {
    if (!seconds) return;
    const end = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(n);
      if (!n) {
        clearInterval(timer);
        effect(2);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [seconds]);
  return seconds ? (
    <h2 className="gold">{left ? left + " s" : "¡Tiempo!"}</h2>
  ) : null;
}
type Point = [number, number];
function Board({
  lines,
  color,
  done,
}: {
  lines: { color: string; path: Point[] }[];
  color: string;
  done: (path: Point[]) => void;
}) {
  const [path, set] = useState<Point[]>([]);
  function point(e: React.PointerEvent<SVGSVGElement>): Point {
    const box = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * 400) / box.width,
      ((e.clientY - box.top) * 400) / box.height,
    ];
  }
  return (
    <svg
      className="board"
      viewBox="0 0 400 400"
      onPointerDown={(e) => {
        if (e.isPrimary) {
          e.currentTarget.setPointerCapture(e.pointerId);
          set([point(e)]);
        }
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          set([...path, point(e)]);
      }}
      onPointerCancel={() => set([])}
      onPointerUp={(e) => {
        if (path.length && e.isPrimary) {
          done([...path, point(e)]);
          set([]);
        }
      }}
    >
      {[...lines, { path, color }].map((l, i) => (
        <polyline
          key={i}
          points={l.path.join(" ")}
          stroke={l.color}
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
type Stage =
  | "list"
  | "intro"
  | "pass"
  | "card"
  | "hidden"
  | "turn"
  | "talk"
  | "vote"
  | "ballot"
  | "out"
  | "last"
  | "end";
function RoleCard({
  p,
  words,
  sample = false,
}: {
  p: Agent;
  words: Pick<Match, "a" | "b" | "cat" | "hint">;
  sample?: boolean;
}) {
  const { rules: r, animate } = useGame();
  const { a, b, cat, hint } = words;
  const white = p.role === "Sr. Blanco",
    spy = p.role === "Infiltrado";
  return (
    <motion.section
      initial={!sample && r.list && animate ? { rotateY: 85 } : false}
      animate={{ rotateY: 0 }}
      transition={{ duration: 0.16 }}
      className={
        (sample ? "card " : "private card ") +
        (white ? "white" : spy ? "red" : "blue")
      }
    >
      {spy ? <div className="spy-eyes" aria-hidden="true" /> : <Avatar p={p} />}
      <h2>{p.role}</h2>
      <h1>
        {white
          ? "Improvisa"
          : spy
            ? r.blind
              ? r.hint
                ? "Pista · " + hint
                : "Sin palabra"
              : b
            : a}
      </h1>
      {(r.category === "Todos" || r.category === p.role) && <p>{cat}</p>}
    </motion.section>
  );
}
const examples: Agent[] = [
  {
    id: "demo-civil",
    face: "🦊",
    color: "#ff985d",
    name: "Civil",
    role: "Civil",
  },
  {
    id: "demo-spy",
    face: "🐼",
    color: "#70dbff",
    name: "Infiltrado",
    role: "Infiltrado",
  },
];
const sampleWords = { a: "Mar", b: "Piscina", cat: "Lugares", hint: "Agua" };
function RoleIntro({ start }: { start: () => void }) {
  const { rules } = useGame();
  const [practice, pick] = useState<number | null>(null);
  const example = (p: Agent) => (
    <RoleCard key={p.id} p={p} words={sampleWords} sample />
  );
  return (
    <div className="role-intro">
      <small>Ejemplo · Para todos</small>
      {practice === null ? (
        <>
          <h1>Así se ven las cartas</h1>
          <div className="examples">{examples.map(example)}</div>
          <p>
            Los civiles comparten palabra.{" "}
            {rules.blind
              ? "El infiltrado debe improvisar."
              : "El infiltrado recibe otra parecida."}
          </p>
          {!rules.list && (
            <button onClick={() => pick(0)}>Practicar el gesto</button>
          )}
        </>
      ) : (
        <>
          <div className="demo-tabs">
            {examples.map((p, i) => (
              <button
                key={p.id}
                aria-pressed={i === practice}
                className={i === practice ? "active" : ""}
                onClick={() => pick(i)}
              >
                {p.role}
              </button>
            ))}
          </div>
          <div className="handoff">
            <Swipe key={practice}>{example(examples[practice])}</Swipe>
          </div>
          <button onClick={() => pick(null)}>Ver ambas cartas</button>
        </>
      )}
      <button className="primary" onClick={start}>
        Empezar reparto
      </button>
    </div>
  );
}
export default function Play({
  game,
  exit,
  again,
}: {
  game: Match;
  exit: () => void;
  again: () => void;
}) {
  const { rules: r, animate } = useGame();
  const { team, a, b } = game;
  const [stage, set] = useState<Stage>("intro"),
    [seen, mark] = useState<string[]>([]),
    [p, select] = useState(team[0]);
  const [alive, keep] = useState(team),
    [round, count] = useState(1),
    [turn, advance] = useState(0),
    [first, begin] = useState(game.first);
  const [votes, vote] = useState<string[]>([]),
    [tie, restrict] = useState<string[]>([]),
    [log, record] = useState<string[]>([]),
    [win, finish] = useState(""),
    [guess, type] = useState("");
  const [lines, draw] = useState<{ color: string; path: Point[] }[]>([]);
  const [saving, busy] = useState(false);
  const current = alive[(first + turn) % alive.length],
    voter = alive[votes.length];
  const candidates = alive.filter((x) => !tie.length || tie.includes(x.id));
  const white = p.role === "Sr. Blanco";
  useEffect(() => {
    function restore() {
      document.documentElement.classList.remove("covered");
    }
    function hide() {
      if (document.hidden || !document.hasFocus())
        document.documentElement.classList.add("covered");
      else restore();
      document
        .querySelectorAll<HTMLElement>(".private")
        .forEach((el) => (el.hidden = true));
      set((s) =>
        s === "card"
          ? "hidden"
          : s === "ballot"
            ? "vote"
            : s === "last"
              ? "out"
              : s,
      );
      type("");
    }
    window.addEventListener("focus", restore);
    window.addEventListener("pageshow", restore);
    window.addEventListener("blur", hide);
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", hide);
    return () => {
      restore();
      window.removeEventListener("focus", restore);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("blur", hide);
      window.removeEventListener("pagehide", hide);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  function next() {
    const ids = [...seen, p.id];
    mark(ids);
    if (ids.length === team.length) set("turn");
    else {
      select(team[ids.length]);
      set(r.list ? "list" : "pass");
    }
  }
  async function resolve(out?: Agent, correct = false) {
    if (saving) return;
    const left = alive.filter((x) => x !== out);
    const outcome = correct ? p.name : winner(left, round, r);
    if (outcome) {
      busy(true);
      const rows = team.map((x) => ({
        game: game.id,
        id: x.id,
        name: x.name,
        role: x.role,
        won: correct
          ? x === p
          : outcome === "Civiles"
            ? x.role === "Civil"
            : x.role !== "Civil" && left.includes(x),
      }));
      try {
        await results.bulkPut(rows);
      } catch {
        alert("No se pudieron guardar las estadísticas en este dispositivo.");
      }
      busy(false);
      finish(
        correct
          ? p.name
          : outcome === "Civiles"
            ? "Civiles"
            : rows
                .filter((x) => x.won)
                .map((x) => x.name)
                .join(" y "),
      );
      effect(1);
      set("end");
      return;
    }
    keep(left);
    advance(0);
    begin((first + Number(!out || alive.indexOf(out) > first)) % left.length);
    count(round + 1);
    set("turn");
  }
  function submit(id: string) {
    const all = [...votes, id];
    if (all.length < alive.length) {
      vote(all);
      set("vote");
      return;
    }
    const top = tally(all);
    const scores =
      candidates
        .map((x) => x.name + " " + all.filter((y) => y === x.id).length)
        .join(" · ") +
      " · Abstenciones " +
      all.filter((x) => !x).length;
    const item =
      "R" + round + (tie.length ? " · Desempate" : "") + " · " + scores;
    vote([]);
    if (top.length > 1 && !tie.length) {
      restrict(top);
      record([...log, item + " · Empate"]);
      set("vote");
      return;
    }
    restrict([]);
    if (top.length !== 1) {
      record([...log, item + " · Sin eliminación"]);
      alert("Sin eliminación. " + scores);
      void resolve();
      return;
    }
    const eliminated = alive.find((x) => x.id === top[0])!;
    record([...log, item + " · Sale " + eliminated.name]);
    select(eliminated);
    effect(2);
    type("");
    set("out");
  }
  function identity(x: Agent) {
    return (
      <>
        <div className="big">
          <Avatar p={x} />
        </div>
        <h1>{x.name}</h1>
      </>
    );
  }
  function tiles(list: Agent[], click: (x: Agent) => void) {
    return (
      <div className="grid">
        {list.map((x) => (
          <button
            key={x.id}
            disabled={stage === "list" && seen.includes(x.id)}
            onClick={() => click(x)}
          >
            <Avatar p={x} />
            <span>{x.name}</span>
            {stage === "list" && seen.includes(x.id) && <Check />}
          </button>
        ))}
      </div>
    );
  }
  let body: ReactNode;
  switch (stage) {
    case "intro":
      body = <RoleIntro start={() => set(r.list ? "list" : "pass")} />;
      break;
    case "list":
      body = (
        <>
          <h1>Elige tu nombre</h1>
          <p>
            {seen.length} de {team.length} cartas consultadas
          </p>
          {tiles(team, (x) => {
            select(x);
            set("pass");
          })}
        </>
      );
      break;
    case "pass":
    case "card": {
      const open = stage === "card";
      const secret = <RoleCard p={p} words={game} />;
      if (!r.list) {
        body = (
          <div className="handoff">
            <small>Pasa el móvil a</small>
            <div className="holder">
              <Avatar p={p} />
              <h2>{p.name}</h2>
            </div>
            <Swipe
              key={p.id}
              next={next}
              last={seen.length === team.length - 1}
            >
              {secret}
            </Swipe>
          </div>
        );
      } else if (open) {
        body = (
          <>
            {secret}
            <button className="primary" onClick={() => set("hidden")}>
              <EyeOff /> Ocultar carta
            </button>
          </>
        );
      } else {
        body = (
          <>
            <small>Pasa el móvil a</small>
            {identity(p)}
            <p>¿Eres {p.name}? Que nadie mire.</p>
            <button className="primary" onClick={() => set("card")}>
              <Eye /> Sí, ver mi carta
            </button>
            <button onClick={() => set("list")}>Volver a la lista</button>
          </>
        );
      }
      break;
    }
    case "hidden":
      body = (
        <>
          <EyeOff size={72} />
          <h1>Carta oculta</h1>
          <button className="primary" onClick={next}>
            {seen.length === team.length - 1
              ? "Comenzar partida"
              : r.list
                ? "Volver a la lista"
                : "Siguiente jugador"}
          </button>
        </>
      );
      break;
    case "turn": {
      function step() {
        if (turn + 1 >= alive.length * r.min) set("talk");
        else advance(turn + 1);
      }
      body = (
        <>
          <small>
            Ronda {round} · Turno {turn + 1}/{alive.length * r.min}
          </small>
          {identity(current)}
          <Clock key={round + "-" + turn} seconds={r.time} />
          {r.mode === "Dibujo" ? (
            <>
              <p>Haz un solo trazo y pasa el móvil.</p>
              <Board
                key={turn}
                lines={lines}
                color={current.color}
                done={(path) => {
                  draw([...lines, { path, color: current.color }]);
                  step();
                }}
              />
            </>
          ) : (
            <>
              <p>
                {r.mode === "Palabras"
                  ? "Da una pista sin decir tu palabra."
                  : "Haz una pregunta indirecta a " +
                    alive[(first + turn + 1) % alive.length].name +
                    "."}
              </p>
              <button className="primary" onClick={step}>
                {turn + 1 === alive.length * r.min
                  ? "Debatir"
                  : "Siguiente turno"}
              </button>
            </>
          )}
        </>
      );
      break;
    }
    case "talk":
      body = (
        <>
          <small>Ronda {round}</small>
          <h1>Debate libre</h1>
          <p>¿Quién ha dado la pista más sospechosa?</p>
          <Clock seconds={r.debate} />
          {lines.length > 0 && (
            <div style={{ pointerEvents: "none" }}>
              <Board lines={lines} color="" done={() => {}} />
            </div>
          )}
          <button className="primary" onClick={() => set("vote")}>
            Votar
          </button>
        </>
      );
      break;
    case "vote":
    case "ballot":
      body = (
        <div key={stage} className={stage === "ballot" ? "private" : ""}>
          <small>
            {tie.length ? "Desempate · " : ""}Voto {votes.length + 1} de{" "}
            {alive.length}
          </small>
          {stage === "vote" && r.secret ? (
            <>
              <p>Pasa el móvil a</p>
              {identity(voter)}
              <button className="primary" onClick={() => set("ballot")}>
                Votar en privado
              </button>
            </>
          ) : (
            <>
              <h2>
                {r.secret
                  ? "¿De quién sospechas?"
                  : "Registra el voto de " + voter.name}
              </h2>
              {tiles(candidates, (x) => submit(x.id))}
              <button onClick={() => submit("")}>Abstención</button>
            </>
          )}
        </div>
      );
      break;
    case "out":
      body = (
        <>
          <small>Fuera de la partida</small>
          <motion.div
            initial={animate ? { scale: 1.6, rotate: 12 } : false}
            animate={{ scale: 1, rotate: 0 }}
          >
            {identity(p)}
          </motion.div>
          {r.show && <h2>{p.role}</h2>}
          <p>{log.at(-1)}</p>
          {r.show && !white ? (
            <button className="primary" onClick={() => resolve(p)}>
              Continuar
            </button>
          ) : (
            <>
              <p>Solo {p.name} debe mirar.</p>
              <button className="primary" onClick={() => set("last")}>
                Continuar en privado
              </button>
            </>
          )}
        </>
      );
      break;
    case "last":
      body = (
        <div className="private">
          <h2>{p.role}</h2>
          {white ? (
            <>
              <p>Última oportunidad. Adivina la palabra civil para ganar.</p>
              <input
                autoComplete="off"
                spellCheck={false}
                placeholder="Tu respuesta"
                value={guess}
                onChange={(e) => type(e.target.value)}
              />
            </>
          ) : (
            <p>Has sido eliminado. Guarda el secreto.</p>
          )}
          <button
            className="primary"
            onClick={() => resolve(p, white && clean(guess) === clean(a))}
          >
            {white ? "Comprobar o pasar" : "Continuar"}
          </button>
        </div>
      );
      break;
    case "end":
      body = (
        <>
          {animate && (
            <div className="confetti">
              {Array.from({ length: 60 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 37) % 100) + "%",
                    animationDelay: i * 0.045 + "s",
                    background: team[i % team.length].color,
                  }}
                />
              ))}
            </div>
          )}
          <Trophy className="gold" size={74} />
          <small>Victoria</small>
          <h1>{win}</h1>
          <section>
            Civiles · {a}
            <br />
            Infiltrado · {r.blind ? "Sin palabra" : b}
          </section>
          <button className="primary" onClick={again}>
            Otra partida
          </button>
          <button onClick={exit}>Inicio</button>
          {team.map((x) => (
            <div className="row" key={x.id}>
              <Avatar p={x} />
              <span>{x.name}</span> · {x.role}
            </div>
          ))}
          <section>
            <h2>Votaciones</h2>
            {log.map((x, i) => (
              <p key={i}>{x}</p>
            ))}
          </section>
          <Stats ids={team.map((x) => x.id)} />
        </>
      );
      break;
  }
  return (
    <div className="play" inert={saving}>
      {stage !== "end" && (
        <button
          className="quit"
          aria-label="Salir"
          onClick={() => {
            if (confirm("¿Abandonar la partida?")) exit();
          }}
        >
          <X />
        </button>
      )}
      {body}
    </div>
  );
}
