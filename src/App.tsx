import { useState, type ComponentProps } from "react";
import {
  Trophy,
  Volume2,
  VolumeX,
  Settings,
  Play as Start,
  BookOpen,
  Users,
  Clock3,
  Smartphone,
  MessagesSquare,
  ScanFace,
  Vote,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Setup, { Preferences } from "./Setup";
import Play from "./Play";
import { Stats, Header } from "./ui";
import { save, useGame } from "./config";
import { choose } from "./words";
import { deal } from "./engine";
import { effect } from "./effects";
const lessons = [
  [
    Smartphone,
    "Pasa el móvil",
    "Levanta la carta para mirar. Puedes repetir hasta pulsar «Siguiente jugador».",
  ],
  [
    ScanFace,
    "Guarda el secreto",
    "Los civiles ven «Mar». El infiltrado podría ver «Piscina». El Sr. Blanco improvisa sin palabra.",
  ],
  [
    MessagesSquare,
    "Da una pista",
    "Di «azul» o «verano». Si eres demasiado preciso, ayudarás al rival. También podéis jugar con preguntas o dibujos.",
  ],
  [
    Vote,
    "Encuentra al intruso",
    "Debatid y votad. Sale quien más votos reciba. Si el Sr. Blanco sale y adivina la palabra, gana. ¡Eliminad a todos los especiales!",
  ],
] as const;
function Tutorial({ go }: { go: () => void }) {
  const [i, set] = useState(0),
    [Icon, title, desc] = lessons[i];
  return (
    <div className="play">
      <small>{i + 1} / 4</small>
      <Icon size={98} className="gold" />
      <h1>{title}</h1>
      <p>{desc}</p>
      <button className="primary" onClick={() => (i === 3 ? go() : set(i + 1))}>
        {i === 3 ? "Jugar" : "Siguiente"}
      </button>
      {i > 0 && <button onClick={() => set(i - 1)}>Anterior</button>}
    </div>
  );
}
export default function App() {
  const s = useGame();
  const [page, set] = useState("Inicio"),
    [game, match] = useState<ComponentProps<typeof Play>["game"]>();
  function go(p: string) {
    window.scrollTo(0, 0);
    set(p);
  }
  function start() {
    const pair = choose(s.rules, s.packs, s.recent);
    if (!pair) {
      alert(
        "No hay parejas con estos filtros. Cambia la dificultad o las categorías.",
      );
      return;
    }
    save({ recent: [pair.a, pair.b, ...s.recent].slice(0, 48) });
    match({
      ...pair,
      team: deal(s.players, s.rules),
      id: crypto.randomUUID(),
      first: s.rules.random ? Math.floor(Math.random() * s.players.length) : 0,
    });
    go("Partida");
  }
  const home = () => {
      match(undefined);
      go("Inicio");
    },
    setup = () => go("Grupo");
  return (
    <MotionConfig reducedMotion={s.animate ? "user" : "always"}>
      <main
        className={s.animate ? "" : "still"}
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest("button")) effect();
        }}
      >
        {page === "Inicio" ? (
          <div className="home">
            <nav>
              <button
                aria-label="Estadísticas"
                onClick={() => go("Resultados")}
              >
                <Trophy />
              </button>
              <div />
              <button
                aria-label="Sonido"
                aria-pressed={s.sound}
                onClick={() => save({ sound: !s.sound })}
              >
                {s.sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button aria-label="Ajustes" onClick={() => go("Ajustes")}>
                <Settings />
              </button>
            </nav>
            <div className="poster">
              <div className="hero" />
              <h1 data-text="INFILTRADO">INFILTRADO</h1>
              <p>¿En quién puedes confiar?</p>
              <div className="actions">
                <button className="primary" onClick={setup}>
                  <Start fill="currentColor" /> Nueva partida
                </button>
                <button className="secondary" onClick={() => go("Cómo jugar")}>
                  <BookOpen /> Cómo jugar
                </button>
                <footer>
                  <Users /> 3–24 jugadores <b /> <Clock3 /> 5–20 min
                </footer>
              </div>
            </div>
          </div>
        ) : (
          <motion.div
            className="shell"
            key={page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {game ? (
              <Play key={game.id} game={game} exit={home} again={start} />
            ) : page === "Grupo" ? (
              <Setup back={home} start={start} />
            ) : (
              <>
                <Header title={page} back={home} />
                {page === "Ajustes" ? (
                  <section>
                    <Preferences />
                  </section>
                ) : page === "Resultados" ? (
                  <Stats />
                ) : (
                  <Tutorial go={setup} />
                )}
              </>
            )}
          </motion.div>
        )}
      </main>
    </MotionConfig>
  );
}
