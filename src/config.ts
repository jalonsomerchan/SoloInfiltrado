import { create } from "zustand";
import { persist } from "zustand/middleware";
export const faces = Array.from(
  "🦊🐼🐸🐯🐙🦁🐨🐵🐶🐱🐰🐻🐲🦄🐧🐝🦉🐺🐥🐮🐷🐹🦖🐳",
);
export const colors = [
  "#ff985d",
  "#70dbff",
  "#50eabf",
  "#ffdb52",
  "#ff83ba",
  "#aa91ff",
];
export type Player = { id: string; name: string; face: string; color: string };
export const player = (i: number, name = "Jugador " + (i + 1)): Player => ({
  id: crypto.randomUUID(),
  name,
  face: faces[i % 24],
  color: colors[i % 6],
});
export const classic = {
  preset: "Clásica",
  spies: 1,
  white: 0,
  surprise: false,
  blind: false,
  hint: true,
  list: false,
  mode: "Palabras",
  multi: false,
  random: true,
  time: 0,
  debate: 60,
  min: 1,
  secret: false,
  show: true,
  majority: true,
  limit: 5,
  category: "Todos",
  cats: [] as string[],
  level: 0,
};
export type Rules = typeof classic;
export const presets: Record<string, Rules> = {
  Rápida: { ...classic, preset: "Rápida", time: 15, debate: 30 },
  Clásica: classic,
  Caótica: {
    ...classic,
    preset: "Caótica",
    surprise: true,
    secret: true,
    multi: true,
    show: false,
    blind: true,
  },
};
export type Pair = [string, string, string, number];
type State = {
  players: Player[];
  groups: Record<string, Player[]>;
  rules: Rules;
  packs: Record<string, Pair[]>;
  sound: boolean;
  vibrate: boolean;
  animate: boolean;
  recent: string[];
};
export const useGame = create<State>()(
  persist<State>(
    () => ({
      players: Array.from({ length: 4 }, (_, i) => player(i)),
      groups: {},
      rules: classic,
      packs: {},
      sound: true,
      vibrate: true,
      animate: true,
      recent: [],
    }),
    { name: "infiltrado1" },
  ),
);
export const save = useGame.setState;
