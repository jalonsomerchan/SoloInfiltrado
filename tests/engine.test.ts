import { it, expect } from "vitest";
import { classic, player } from "../src/config";
import { deal, winner } from "../src/engine";
import { tally } from "../src/votes";
import { dictionary, choose, clean } from "../src/words";
const players = Array.from({ length: 24 }, (_, i) => player(i));
it("reparte exactamente todas las combinaciones legales", () => {
  for (let n = 3; n <= 24; n++)
    for (let spies = 0; spies < n; spies++)
      for (let white = 0; white < n - spies; white++) {
        const assign = () =>
          deal(players.slice(0, n), { ...classic, spies, white });
        if (!spies && !white) {
          expect(assign).toThrow();
          continue;
        }
        const team = assign();
        expect(team.filter((x) => x.role === "Infiltrado")).toHaveLength(spies);
        expect(team.filter((x) => x.role === "Sr. Blanco")).toHaveLength(white);
        expect(team.filter((x) => x.role === "Civil")).toHaveLength(
          n - spies - white,
        );
      }
});
it("mantiene civiles y especiales en sorpresa", () => {
  for (let i = 3; i <= 24; i++) {
    const team = deal(players.slice(0, i), { ...classic, surprise: true });
    expect(
      team.some((x) => x.role === "Civil") &&
        team.some((x) => x.role !== "Civil"),
    ).toBe(true);
  }
});
it("empates, mayoría simple y abstenciones", () => {
  expect(tally(["a", "b", ""])).toEqual(["a", "b"]);
  expect(tally(["a", "b", "b", ""])).toEqual(["b"]);
  expect(tally(["", ""])).toEqual([]);
});
it("victoria clásica, paridad y supervivencia", () => {
  const team = deal(players.slice(0, 4), classic);
  const civilians = team.filter((x) => x.role === "Civil"),
    spy = team.find((x) => x.role !== "Civil")!;
  const r = { ...classic, multi: true };
  expect(winner(civilians, 1, r)).toBe("Civiles");
  expect(winner(team, 1, classic)).toBe("Supervivientes");
  expect(winner(team, 1, r)).toBeUndefined();
  expect(winner([spy, civilians[0]], 1, r)).toBe("Supervivientes");
  expect(
    winner([spy, civilians[0]], 1, { ...r, majority: false }),
  ).toBeUndefined();
  expect(winner(team, 5, r)).toBe("Supervivientes");
});
it("parejas únicas, distintas, con vínculo temático y dificultad", () => {
  const pairs = Object.values(dictionary).flat();
  expect(Object.keys(dictionary)).toHaveLength(13);
  expect(
    new Set(pairs.map(([a, b]) => [clean(a), clean(b)].sort().join("|"))).size,
  ).toBe(2340);
  expect(
    pairs.every(
      ([a, b, h, d]) =>
        a && b && h && clean(a) !== clean(b) && [1, 2, 3].includes(d),
    ),
  ).toBe(true);
  const pair = choose({ ...classic, cats: ["Animales"], level: 1 }, {}, [
    "vaca",
    "pato",
  ])!;
  expect(pair.cat).toBe("Animales");
  expect([pair.a, pair.b].some((w) => ["vaca", "pato"].includes(w))).toBe(
    false,
  );
});
