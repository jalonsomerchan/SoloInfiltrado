import { useState } from "react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Trash2,
  Shuffle,
  Plus,
  Users,
  ChevronRight,
  Pencil,
} from "lucide-react";
import {
  player,
  colors,
  faces,
  useGame,
  save,
  presets,
  type Player,
  type Rules,
  type Pair,
} from "./config";
import { clean, dictionary } from "./words";
import { Header, Avatar, Toggle } from "./ui";
function Row({
  p,
  edit,
  remove,
}: {
  p: Player;
  edit: () => void;
  remove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: p.id });
  return (
    <div
      ref={setNodeRef}
      className="row"
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label={"Mover " + p.name}
        style={{ touchAction: "none" }}
      >
        <GripVertical />
      </button>
      <button className="grow" onClick={edit}>
        <Avatar p={p} />
        {p.name}
        <Pencil size={16} />
      </button>
      <button aria-label={"Eliminar " + p.name} onClick={remove}>
        <Trash2 size={19} />
      </button>
    </div>
  );
}
export function Players({ next }: { next: () => void }) {
  const { players, groups } = useGame();
  const [draft, set] = useState<Player>(),
    [group, g] = useState(""),
    [open, o] = useState(false);
  const update = (players: Player[]) => save({ players });
  if (draft)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const p = { ...draft, name: draft.name.trim() };
          update(
            players.some((x) => x.id === p.id)
              ? players.map((x) => (x.id === p.id ? p : x))
              : [...players, p],
          );
          set(undefined);
        }}
      >
        <div className="big">
          <Avatar p={draft} />
        </div>
        <input
          placeholder="Nombre"
          autoFocus
          maxLength={18}
          value={draft.name}
          onFocus={(e) => e.target.select()}
          onChange={(e) => set({ ...draft, name: e.target.value })}
        />
        <div className="faces">
          {faces.map((face) => (
            <button
              type="button"
              className={face === draft.face ? "active" : ""}
              key={face}
              onClick={() => set({ ...draft, face })}
            >
              {face}
            </button>
          ))}
          {colors.map((color) => (
            <button
              type="button"
              style={{ background: color }}
              key={color}
              onClick={() => set({ ...draft, color })}
            >
              {color === draft.color ? "✓" : ""}
            </button>
          ))}
        </div>
        <button
          className="primary"
          disabled={
            !draft.name.trim() ||
            players.some(
              (x) => x.id !== draft.id && clean(x.name) === clean(draft.name),
            )
          }
        >
          Guardar jugador
        </button>
        <button type="button" onClick={() => set(undefined)}>
          Cancelar
        </button>
      </form>
    );
  return (
    <>
      <div className="flex">
        <button onClick={() => o(!open)}>
          <Users /> Grupos
        </button>
        <button onClick={() => update(shuffle(players))}>
          <Shuffle /> Mezclar
        </button>
      </div>
      {open && (
        <section>
          <div className="flex">
            <input
              placeholder="Nombre del grupo"
              maxLength={24}
              value={group}
              onChange={(e) => g(e.target.value)}
            />
            <button
              disabled={!group.trim() || players.length < 3}
              onClick={() => {
                save({ groups: { ...groups, [group.trim()]: players } });
                g("");
              }}
            >
              {Object.hasOwn(groups, group.trim()) ? "Actualizar" : "Guardar"}
            </button>
          </div>
          {Object.entries(groups).map(([name, list]) => (
            <div key={name} className="flex">
              <button
                onClick={() => {
                  update(list);
                  o(false);
                }}
              >
                {name} ({list.length})
              </button>
              <button
                onClick={() => {
                  const copy = { ...groups };
                  delete copy[name];
                  save({ groups: copy });
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </section>
      )}
      <p>
        {players.length} jugadores · Toca para editar o arrastra para ordenar
      </p>
      <DndContext
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over)
            update(
              arrayMove(
                players,
                players.findIndex((x) => x.id === active.id),
                players.findIndex((x) => x.id === over.id),
              ),
            );
        }}
      >
        <SortableContext items={players} strategy={verticalListSortingStrategy}>
          {players.map((p) => (
            <Row
              key={p.id}
              p={p}
              edit={() => set(p)}
              remove={() => update(players.filter((x) => x !== p))}
            />
          ))}
        </SortableContext>
      </DndContext>
      <button
        className="wide"
        disabled={players.length >= 24}
        onClick={() => set(player(players.length, ""))}
      >
        <Plus /> Añadir jugador
      </button>
      <button
        className="primary sticky"
        disabled={players.length < 3}
        onClick={next}
      >
        {players.length < 3 ? "Mínimo 3 jugadores" : "Continuar"}{" "}
        <ChevronRight />
      </button>
    </>
  );
}
import { shuffle } from "./engine";
function Pack() {
  const { packs, rules } = useGame();
  const [name, n] = useState(""),
    [rows, s] = useState(""),
    [level, l] = useState(2);
  const pairs = rows
    .trim()
    .split("\n")
    .map((line) => line.split(",").map((x) => x.trim()));
  const valid =
    name.trim() &&
    name.trim() !== "Aleatoria" &&
    !Object.hasOwn(dictionary, name.trim()) &&
    pairs.every(
      (a) =>
        a.length === 3 &&
        a.every((x) => x.length > 0 && x.length <= 32) &&
        new Set(a.map(clean)).size === 3,
    );
  return (
    <details>
      <summary>Crear paquete</summary>
      <input
        placeholder="Nombre del paquete"
        value={name}
        maxLength={24}
        onChange={(e) => n(e.target.value)}
      />
      <p>
        Una pareja por línea. Elige dos palabras distintas con una pista común y
        rasgos que permitan diferenciarlas.
      </p>
      <textarea
        placeholder="Luna, Sol, Cielo"
        value={rows}
        onChange={(e) => s(e.target.value)}
      />
      <select value={level} onChange={(e) => l(+e.target.value)}>
        {["Fácil", "Media", "Difícil"].map((x, i) => (
          <option key={x} value={i + 1}>
            {x}
          </option>
        ))}
      </select>
      <button
        disabled={!valid}
        onClick={() => {
          save({
            packs: {
              ...packs,
              [name.trim()]: pairs.map((a) => [...a, level] as Pair),
            },
            rules: { ...rules, cats: [name.trim()], level },
          });
          s("");
          n("");
        }}
      >
        {Object.hasOwn(packs, name.trim())
          ? "Reemplazar"
          : "Guardar y seleccionar"}
      </button>
    </details>
  );
}
export default function Setup({
  back,
  start,
}: {
  back: () => void;
  start: () => void;
}) {
  const [step, set] = useState(false);
  const { players, rules: r, packs } = useGame();
  function put<K extends keyof Rules>(key: K, value: Rules[K]) {
    save({ rules: { ...r, [key]: value, preset: "Personalizada" } });
  }
  const toggle = (key: keyof Rules, name: string) => (
    <Toggle name={name} on={!!r[key]} change={() => put(key, !r[key])} />
  );
  const pick = (
    key: keyof Rules,
    name: string,
    opts: (string | number)[],
    labels?: string[],
  ) => (
    <label>
      {name}
      <select
        value={String(r[key])}
        onChange={(e) => put(key, opts[e.target.selectedIndex])}
      >
        {opts.map((x, i) => (
          <option key={x} value={x}>
            {labels?.[i] ?? x}
          </option>
        ))}
      </select>
    </label>
  );
  const nums = Array.from(
    { length: Math.max(players.length, r.spies + 1, r.white + 1) },
    (_, i) => i,
  );
  const bad =
    !r.surprise &&
    (!(r.spies + r.white) || r.spies + r.white >= players.length);
  return (
    <>
      <Header
        back={() => (step ? set(false) : back())}
        title={step ? "Reglas" : "Jugadores"}
      />
      {!step ? (
        <Players
          next={() => {
            window.scrollTo(0, 0);
            set(true);
          }}
        />
      ) : (
        <>
          <div className="chips">
            {[...Object.keys(presets), "Personalizada"].map((x) => (
              <button
                className={r.preset === x ? "active" : ""}
                key={x}
                onClick={() =>
                  save({ rules: presets[x] ?? { ...r, preset: x } })
                }
              >
                {x}
              </button>
            ))}
          </div>
          <section>
            {pick("mode", "Modalidad", ["Palabras", "Preguntas", "Dibujo"])}
            <label>
              Reparto
              <select value={+r.list} onChange={() => put("list", !r.list)}>
                <option value="0">Pasar el móvil</option>
                <option value="1">Elegir de la lista</option>
              </select>
            </label>
            {toggle("multi", "Varias rondas")}
            {toggle("surprise", "Roles sorpresa")}
            {!r.surprise ? (
              <>
                {pick("spies", "Infiltrados", nums)}
                {pick("white", "Sres. Blanco", nums)}
              </>
            ) : (
              <p>El móvil elegirá en secreto los roles especiales.</p>
            )}
            {bad && (
              <p>
                Necesitas al menos un civil y un rol especial. Revisa las
                cantidades.
              </p>
            )}
          </section>
          <details>
            <summary>Categorías · {r.cats.length || "Aleatoria"}</summary>
            <div className="chips">
              {["Aleatoria", ...Object.keys({ ...dictionary, ...packs })].map(
                (x) => (
                  <button
                    key={x}
                    className={
                      (x === "Aleatoria" ? !r.cats.length : r.cats.includes(x))
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      put(
                        "cats",
                        x === "Aleatoria"
                          ? []
                          : r.cats.includes(x)
                            ? r.cats.filter((y) => x !== y)
                            : [...r.cats, x],
                      )
                    }
                  >
                    {x}
                  </button>
                ),
              )}
            </div>
            {pick(
              "level",
              "Dificultad",
              [0, 1, 2, 3],
              ["Todas", "Fácil", "Media", "Difícil"],
            )}
            <Pack />
          </details>
          <details>
            <summary>Ajustes avanzados</summary>
            {toggle("blind", "Infiltrado sin palabra")}
            {r.blind && toggle("hint", "Dar pista al infiltrado")}
            {pick("category", "Mostrar categoría a", [
              "Todos",
              "Civil",
              "Infiltrado",
              "Sr. Blanco",
              "Nadie",
            ])}
            {toggle("random", "Primer jugador aleatorio")}
            {pick(
              "time",
              "Segundos por turno",
              [0, 10, 15, 20, 30, 45, 60, 90, 120],
              ["Sin límite"],
            )}
            {pick(
              "debate",
              "Segundos de debate",
              [0, 30, 60, 90, 120, 180, 300],
              ["Sin límite"],
            )}
            {pick("min", "Vueltas antes de votar", [1, 2, 3, 4, 5])}
            {toggle("secret", "Voto secreto")}
            {toggle("show", "Revelar eliminados")}
            {r.multi && (
              <>
                {toggle("majority", "Victoria por paridad o mayoría")}
                {pick(
                  "limit",
                  "Límite de rondas",
                  [2, 3, 4, 5, 6, 8, 10, 15, 24],
                )}
              </>
            )}
            <Preferences />
          </details>
          <details>
            <summary>¿Quién gana?</summary>Los civiles ganan al eliminar a todos
            los especiales. Sin civiles, al terminar{" "}
            {r.multi ? r.limit + " rondas" : "la única ronda"}
            {r.multi && r.majority
              ? " o si los especiales igualan o superan a los civiles tras una votación"
              : ""}
            , ganan los especiales que sigan dentro. Un Sr. Blanco eliminado que
            acierte la palabra gana en solitario. En empate se repite una vez
            entre los empatados. Si persiste o todos se abstienen, nadie sale.
          </details>
          <button className="primary sticky" disabled={bad} onClick={start}>
            Repartir roles <ChevronRight />
          </button>
        </>
      )}
    </>
  );
}
export function Preferences() {
  const s = useGame();
  return (
    <>
      {(["sound", "vibrate", "animate"] as const).map((k, i) => (
        <Toggle
          key={k}
          name={["Sonido", "Vibración", "Animaciones"][i]}
          on={s[k]}
          change={() => save({ [k]: !s[k] })}
        />
      ))}
    </>
  );
}
