export function tally(ballots: string[]) {
  const scores = new Map<string, number>();
  for (const id of ballots) if (id) scores.set(id, (scores.get(id) ?? 0) + 1);
  return [...scores.keys()].filter(
    (id) => scores.get(id) === Math.max(...scores.values()),
  );
}
