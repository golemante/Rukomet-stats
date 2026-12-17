import type { Player, Shot, Zone } from "../types";
import { zoneOf } from "./geometry";

// =====================================================================
// Statistika šuteva. Čiste funkcije, bez Reacta i baze.
//
// Definicije (dogovorene, ne mijenjati usred posla):
//   šutevi            = svi zabilježeni (uključuju blokade i promašaje)
//   šutevi u okvir    = golovi + obrane
//   učinkovitost      = golovi / šutevi
//   postotak obrana   = obrane / (obrane + golovi)
//   blokada, pored i stativa NE ulaze u statistiku vratara.
// Uz svaki postotak ide n = nazivnik tog postotka.
// =====================================================================

/** Redoslijed zona u tablicama (slijeva nadesno, pa blizu i daleki). */
export const ZONE_ORDER: readonly Zone[] = [
  "krilo_l",
  "vanjski_l",
  "vanjski_s",
  "vanjski_d",
  "krilo_d",
  "blizu",
  "daleki",
];

// ----------------------------- Zbrojevi ------------------------------

export interface Tally {
  /** Svi šutevi, uključujući blokade, promašaje i stative. */
  shots: number;
  goals: number;
  saves: number;
  blocks: number;
  wides: number;
  posts: number;
}

export function emptyTally(): Tally {
  return { shots: 0, goals: 0, saves: 0, blocks: 0, wides: 0, posts: 0 };
}

export function tally(shots: readonly Pick<Shot, "outcome">[]): Tally {
  const t = emptyTally();
  for (const s of shots) {
    t.shots++;
    switch (s.outcome) {
      case "gol":
        t.goals++;
        break;
      case "obrana":
        t.saves++;
        break;
      case "blokada":
        t.blocks++;
        break;
      case "pored":
        t.wides++;
        break;
      case "stativa":
        t.posts++;
        break;
    }
  }
  return t;
}

/** Šutevi u okvir = golovi + obrane. */
export function onTarget(t: Tally): number {
  return t.goals + t.saves;
}

// ----------------------------- Postoci -------------------------------

export interface Rate {
  num: number;
  /** Nazivnik; to je i "n" koji se ispisuje uz postotak. */
  den: number;
  /** 0 do 100, ili null kad je nazivnik 0. */
  pct: number | null;
}

export function rate(num: number, den: number): Rate {
  return { num, den, pct: den === 0 ? null : (num / den) * 100 };
}

/** Učinkovitost šutera (ili zone) = golovi / šutevi. */
export function efficiency(t: Tally): Rate {
  return rate(t.goals, t.shots);
}

/** Postotak obrana vratara = obrane / (obrane + golovi). */
export function savePct(t: Tally): Rate {
  return rate(t.saves, t.saves + t.goals);
}

/** "67 % (n=3)", a bez šuteva "– (n=0)". */
export function formatRate(r: Rate): string {
  if (r.pct === null) return `– (n=${r.den})`;
  return `${Math.round(r.pct)} % (n=${r.den})`;
}

// ------------------------------ Filteri ------------------------------

export interface ShotFilter {
  half?: 1 | 2;
  /** undefined = svi, null = samo nepoznat šuter, string = id igrača. */
  shooterId?: string | null;
  /** undefined = svi, null = samo šutevi bez upisanog vratara. */
  goalkeeperId?: string | null;
  zone?: Zone;
  // Filter stanja (višak/manjak) dolazi kasnije: jedno polje ovdje i jedan if dolje.
}

export function filterShots(shots: readonly Shot[], f: ShotFilter): Shot[] {
  return shots.filter((s) => {
    if (f.half !== undefined && s.half !== f.half) return false;
    if (f.shooterId !== undefined && (s.shooterId ?? null) !== f.shooterId)
      return false;
    if (
      f.goalkeeperId !== undefined &&
      (s.goalkeeperId ?? null) !== f.goalkeeperId
    )
      return false;
    if (f.zone !== undefined && zoneOf(s) !== f.zone) return false;
    return true;
  });
}

// ---------------------------- Po zonama ------------------------------

export interface ZoneRow {
  zone: Zone;
  tally: Tally;
  efficiency: Rate;
  savePct: Rate;
}

/** Uvijek vraća sve zone, redom iz ZONE_ORDER (i one bez šuteva). */
export function statsByZone(shots: readonly Shot[]): ZoneRow[] {
  const byZone = new Map<Zone, Shot[]>(ZONE_ORDER.map((z) => [z, []]));
  for (const s of shots) byZone.get(zoneOf(s))?.push(s);
  return ZONE_ORDER.map((zone) => {
    const t = tally(byZone.get(zone) ?? []);
    return { zone, tally: t, efficiency: efficiency(t), savePct: savePct(t) };
  });
}

// --------------------------- Po šuterima -----------------------------

export interface ShooterRow {
  /** null = nepoznat šuter. */
  shooterId: string | null;
  /** Nema ga za nepoznatog šutera ni ako id nije u popisu. */
  player?: Player;
  tally: Tally;
  efficiency: Rate;
}

/**
 * Samo igrači koji su šutirali. Poredak: više šuteva prvo, pa manji broj dresa;
 * nepoznat šuter uvijek na kraju.
 */
export function statsByShooter(
  shots: readonly Shot[],
  roster: readonly Player[],
): ShooterRow[] {
  const playersById = new Map(roster.map((p) => [p.id, p]));
  const groups = new Map<string | null, Shot[]>();
  for (const s of shots) {
    const key = s.shooterId ?? null;
    const list = groups.get(key);
    if (list) list.push(s);
    else groups.set(key, [s]);
  }
  const rows: ShooterRow[] = [...groups].map(([shooterId, list]) => {
    const t = tally(list);
    return {
      shooterId,
      player: shooterId === null ? undefined : playersById.get(shooterId),
      tally: t,
      efficiency: efficiency(t),
    };
  });
  return rows.sort((a, b) => {
    if ((a.shooterId === null) !== (b.shooterId === null)) {
      return a.shooterId === null ? 1 : -1;
    }
    return (
      b.tally.shots - a.tally.shots ||
      (a.player?.number ?? 999) - (b.player?.number ?? 999)
    );
  });
}

// ---------------------------- Po vratarima ---------------------------

export interface GoalkeeperRow {
  /** null = šutevi bez upisanog vratara. */
  goalkeeperId: string | null;
  player?: Player;
  tally: Tally;
  savePct: Rate;
}

/**
 * Svi vratari iz popisa (i s nula šuteva), po broju dresa. Red "bez vratara"
 * postoji samo ako takvih šuteva ima.
 */
export function statsByGoalkeeper(
  shots: readonly Shot[],
  goalkeepers: readonly Player[],
): GoalkeeperRow[] {
  const sorted = [...goalkeepers].sort((a, b) => a.number - b.number);
  const rows: GoalkeeperRow[] = sorted.map((player) => {
    const t = tally(shots.filter((s) => s.goalkeeperId === player.id));
    return { goalkeeperId: player.id, player, tally: t, savePct: savePct(t) };
  });
  const known = new Set(goalkeepers.map((g) => g.id));
  const orphan = shots.filter(
    (s) => !s.goalkeeperId || !known.has(s.goalkeeperId),
  );
  if (orphan.length > 0) {
    const t = tally(orphan);
    rows.push({ goalkeeperId: null, tally: t, savePct: savePct(t) });
  }
  return rows;
}

// ----------------------------- Mreža gola ----------------------------

export interface GoalCellStats {
  goals: number;
  saves: number;
  posts: number;
  /** Obrane / (obrane + golovi) za šutove usmjerene u to polje. */
  savePct: Rate;
}

export interface GoalGridStats {
  /** cells[redak][stupac]: redak 0 = gore, stupac 0 = lijevo (iz perspektive šutera). */
  cells: GoalCellStats[][];
  /** Šutevi upisani u mrežu. */
  placed: number;
  /** Gol, obrana ili stativa bez upisanog mjesta u golu (nisu u mreži). */
  missing: number;
}

export function goalGridStats(shots: readonly Shot[]): GoalGridStats {
  const raw = Array.from({ length: 3 }, () =>
    Array.from({ length: 3 }, () => ({ goals: 0, saves: 0, posts: 0 })),
  );
  let placed = 0;
  let missing = 0;
  for (const s of shots) {
    if (
      s.outcome !== "gol" &&
      s.outcome !== "obrana" &&
      s.outcome !== "stativa"
    )
      continue;
    if (s.goalRow === undefined || s.goalCol === undefined) {
      missing++;
      continue;
    }
    const cell = raw[s.goalRow][s.goalCol];
    if (s.outcome === "gol") cell.goals++;
    else if (s.outcome === "obrana") cell.saves++;
    else cell.posts++;
    placed++;
  }
  return {
    cells: raw.map((row) =>
      row.map((c) => ({ ...c, savePct: rate(c.saves, c.saves + c.goals) })),
    ),
    placed,
    missing,
  };
}
