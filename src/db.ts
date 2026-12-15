import Dexie, { type EntityTable } from "dexie";
import type { Match, Shot } from "./types";

export const db = new Dexie("rukomet-stats") as Dexie & {
  matches: EntityTable<Match, "id">;
  shots: EntityTable<Shot, "id">;
};

// Ako shemu ikad mijenjamo, dodajemo db.version(2)... i NE diramo version(1).
db.version(1).stores({
  matches: "id, date, createdAt",
  shots: "id, matchId, createdAt, [matchId+createdAt]",
});

/** Novi id. Rezervna varijanta jer crypto.randomUUID postoji samo na HTTPS-u i localhostu. */
export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------------------- Utakmice -------------------------------

export type NewMatch = Omit<Match, "id" | "createdAt">;

export async function createMatch(input: NewMatch): Promise<Match> {
  const match: Match = { ...input, id: newId(), createdAt: Date.now() };
  await db.matches.add(match);
  return match;
}

export async function updateMatch(
  id: string,
  patch: Partial<Omit<Match, "id" | "createdAt">>,
): Promise<void> {
  await db.matches.update(id, patch);
}

export async function getMatch(id: string): Promise<Match | undefined> {
  return db.matches.get(id);
}

/** Briše utakmicu i sve njezine šuteve. */
export async function deleteMatch(id: string): Promise<void> {
  await db.transaction("rw", db.matches, db.shots, async () => {
    await db.shots.where("matchId").equals(id).delete();
    await db.matches.delete(id);
  });
}

// ------------------------------ Šutevi -------------------------------

export type NewShot = Omit<Shot, "id" | "createdAt">;

export async function addShot(input: NewShot): Promise<Shot> {
  const shot: Shot = { ...input, id: newId(), createdAt: Date.now() };
  await db.shots.add(shot);
  return shot;
}

export async function updateShot(
  id: string,
  patch: Partial<Omit<Shot, "id" | "matchId" | "createdAt">>,
): Promise<void> {
  await db.shots.update(id, patch);
}

export async function deleteShot(id: string): Promise<void> {
  await db.shots.delete(id);
}

/** Svi šutevi utakmice, redom kako su uneseni. */
export async function getShotsForMatch(matchId: string): Promise<Shot[]> {
  return db.shots
    .where("[matchId+createdAt]")
    .between([matchId, Dexie.minKey], [matchId, Dexie.maxKey])
    .toArray();
}
