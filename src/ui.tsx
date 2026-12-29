import { useEffect, useState } from "react";
import { ArrowLeft, Check, X } from "lucide-react";
import type { Player } from "./config";
import { results, type Result } from "./stats";
import { roles } from "./engine";
export function Avatar({ p }: { p: Player }) {
  return (
    <span className="avatar" style={{ background: p.color }}>
      {p.face}
    </span>
  );
}
export function Header({ back, title }: { back: () => void; title: string }) {
  return (
    <header>
      <button aria-label="Volver" onClick={back}>
        <ArrowLeft />
      </button>
      <h2>{title}</h2>
      <i />
    </header>
  );
}
export function Toggle({
  name,
  on,
  change,
}: {
  name: string;
  on: boolean;
  change: () => void;
}) {
  return (
    <button role="switch" aria-checked={on} className="toggle" onClick={change}>
      {name}
      <span>{on ? <Check /> : <X />}</span>
    </button>
  );
}
export function Stats({ ids }: { ids?: string[] }) {
  const [data, set] = useState<Result[]>([]);
  useEffect(() => {
    results.toArray().then(set);
  }, []);
  return (
    <section>
      <h2>Estadísticas</h2>
      {!data.length && <p>Completa una partida para ver tus resultados.</p>}
      {[...new Set(ids ?? data.map((x) => x.id))].map((id) => {
        const rows = data.filter((x) => x.id === id),
          wins = rows.filter((x) => x.won).length;
        return rows.length ? (
          <details key={id}>
            <summary>
              {rows.at(-1)?.name} · {Math.round((wins * 100) / rows.length)} %
            </summary>
            {wins} victorias en {rows.length} partidas
            {roles.map((role) => {
              const rr = rows.filter((x) => x.role === role);
              return (
                <p key={role}>
                  {role} · {rr.filter((x) => x.won).length} de {rr.length}
                </p>
              );
            })}
          </details>
        ) : null;
      })}
    </section>
  );
}
