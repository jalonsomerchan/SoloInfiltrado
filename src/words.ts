import type { Pair, Rules } from "./config";
const files = import.meta.glob<Pair[]>("./data/*.json", {
  eager: true,
  import: "default",
});
export const dictionary = Object.fromEntries(
  Object.entries(files).map(([key, v]) => [key.slice(7, -5).normalize("NFC"), v]),
);
export const clean = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function choose(r: Rules, packs: typeof dictionary, recent: string[]) {
  const pool = Object.entries({ ...dictionary, ...packs }).flatMap(
    ([cat, rows]) =>
      r.cats.length && !r.cats.includes(cat)
        ? []
        : rows
            .filter((row) => !r.level || row[3] === r.level)
            .map(([a, b, hint]) => ({ a, b, hint, cat })),
  );
  for (let n = recent.length; n >= 0; n -= 2) {
    const ok = pool.filter(
      (x) => ![x.a, x.b].some((w) => recent.slice(0, n).includes(w)),
    );
    if (ok.length) {
      const x = ok[Math.floor(Math.random() * ok.length)];
      return Math.random() < 0.5 ? x : { ...x, a: x.b, b: x.a };
    }
  }
}
