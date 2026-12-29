import type { Rules, Player } from "./config";
export const roles = ["Civil", "Infiltrado", "Sr. Blanco"] as const;
export type Role = (typeof roles)[number];
export type Agent = Player & { role: Role };
export function shuffle<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function deal(players: Player[], r: Rules): Agent[] {
  let { spies, white } = r;
  if (r.surprise) {
    const total =
      1 + Math.floor(Math.random() * Math.ceil((players.length - 1) / 3));
    white = Math.floor(Math.random() * (total + 1));
    spies = total - white;
  }
  if (
    spies + white < 1 ||
    spies + white >= players.length ||
    Math.min(spies, white) < 0
  )
    throw Error("Reparto inválido");
  const deck = shuffle(
    players.map((_, i) => roles[i < spies ? 1 : i < spies + white ? 2 : 0]),
  );
  return players.map((p, i) => ({ ...p, role: deck[i] }));
}
export function winner(alive: Agent[], round: number, r: Rules) {
  const civilians = alive.filter((p) => p.role === "Civil").length;
  if (civilians === alive.length) return "Civiles";
  if (
    !civilians ||
    !r.multi ||
    round >= r.limit ||
    (r.majority && alive.length >= 2 * civilians)
  )
    return "Supervivientes";
}
