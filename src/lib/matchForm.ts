import type { Player, Shot } from "../types";

/** Redak u uređivaču popisa igrača. Broj je tekst da se može prazniti dok se tipka. */
export interface PlayerDraft {
  id: string;
  number: string;
  name: string;
}

export function toDrafts(players: Player[]): PlayerDraft[] {
  return [...players]
    .sort((a, b) => a.number - b.number)
    .map((p) => ({ id: p.id, number: String(p.number), name: p.name ?? "" }));
}

/** Broj dresa: cijeli broj 0 do 99, ili null ako tekst nije ispravan. */
export function parseJersey(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,2}$/.test(t)) return null;
  return Number.parseInt(t, 10);
}

export function isEmptyDraft(d: PlayerDraft): boolean {
  return d.number.trim() === "" && d.name.trim() === "";
}

/** Greške po retku (ključ je id retka). Prazni retci se ignoriraju. */
export function rosterErrors(drafts: PlayerDraft[]): Map<string, string> {
  const errors = new Map<string, string>();
  const seen = new Set<number>();
  for (const d of drafts) {
    if (isEmptyDraft(d)) continue;
    const n = parseJersey(d.number);
    if (n === null) {
      errors.set(d.id, "Unesi broj dresa (0–99).");
    } else if (seen.has(n)) {
      errors.set(d.id, `Broj ${n} već postoji.`);
    } else {
      seen.add(n);
    }
  }
  return errors;
}

/** Pretvara retke u igrače (sortirano po broju). Pozivati tek kad nema grešaka. */
export function draftsToPlayers(drafts: PlayerDraft[]): Player[] {
  return drafts
    .filter((d) => !isEmptyDraft(d))
    .map((d) => {
      const number = parseJersey(d.number);
      if (number === null) throw new Error("Neispravan broj dresa");
      const name = d.name.trim();
      return name ? { id: d.id, number, name } : { id: d.id, number };
    })
    .sort((a, b) => a.number - b.number);
}

/** Koliko se puta koji igrač (šuter ili vratar) spominje u šutevima. */
export function playerUsage(
  shots: Pick<Shot, "shooterId" | "goalkeeperId">[],
): Map<string, number> {
  const usage = new Map<string, number>();
  const bump = (id?: string) => {
    if (id) usage.set(id, (usage.get(id) ?? 0) + 1);
  };
  for (const s of shots) {
    bump(s.shooterId);
    bump(s.goalkeeperId);
  }
  return usage;
}

/** "1 šut", "2 šuta", "5 šuteva", "11 šuteva", "21 šut". */
export function formatShots(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} šut`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} šuta`;
  return `${n} šuteva`;
}

/** '2026-12-05' -> '5. 12. 2026.' (neispravan unos vraća nepromijenjen). */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])}. ${Number(m[2])}. ${m[1]}.`;
}

/** Današnji datum u lokalnoj zoni kao ISO ('YYYY-MM-DD'). */
export function todayIso(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
