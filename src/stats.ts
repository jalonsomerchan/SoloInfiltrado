import Dexie, { type Table } from "dexie";
import type { Role } from "./engine";
export type Result = {
  game: string;
  id: string;
  name: string;
  role: Role;
  won: boolean;
};
const db = new Dexie("Infiltrado");
db.version(1).stores({ results: "[game+id],id" });
export const results: Table<Result> = db.table("results");
