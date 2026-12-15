// =====================================================================
// types.ts: UGOVOR između svih nas.
// Mijenjamo ga samo dogovorno (vidi plan, odjeljak 9).
//
// Koordinate: metri, ishodište je SREDINA NAŠE LINIJE GOLA.
//   x: -10 .. 10  (negativno = lijevo, iz perspektive šutera)
//   y:   0 .. 20  (udaljenost od linije gola)
// =====================================================================

/** Ishod šuta. */
export type Outcome = "gol" | "obrana" | "blokada" | "pored" | "stativa";

/** Brojčano stanje, iz perspektive protivnika (koji napada). */
export type Situation = "jednako" | "visak" | "manjak" | "prazan_gol";

export type ShotType =
  | "vanjski"
  | "krilo"
  | "pivot"
  | "probijanje"
  | "kontra"
  | "sedmerac";

/** Zona terena (računa se iz koordinata, ne sprema se u bazu). */
export type Zone =
  | "krilo_l"
  | "krilo_d"
  | "blizu"
  | "vanjski_l"
  | "vanjski_s"
  | "vanjski_d"
  | "daleki";

export interface Player {
  id: string;
  number: number;
  name?: string;
}

export interface Match {
  id: string;
  /** ISO datum, npr. '2026-12-15'. */
  date: string;
  opponentName: string;
  /** Popis momčadi protivnika (šuteri). */
  opponentRoster: Player[];
  /** Naši vratari. */
  goalkeepers: Player[];
  notes?: string;
  createdAt: number;
}

export interface Shot {
  id: string;
  matchId: string;
  half: 1 | 2;
  /** Metri, vidi zaglavlje. */
  x: number;
  y: number;
  /** Prazno = nepoznat šuter. */
  shooterId?: string;
  outcome: Outcome;
  /** Mjesto u golu, iz perspektive šutera: stupac 0 = lijevo, 2 = desno. */
  goalCol?: 0 | 1 | 2;
  /** Redak 0 = gore, 2 = dolje. */
  goalRow?: 0 | 1 | 2;
  shotType?: ShotType;
  situation: Situation;
  goalkeeperId?: string;
  /** Vrijeme na satu utakmice (sekunde), opcionalno. */
  clockSec?: number;
  /** Vrijeme u snimci (sekunde), opcionalno. */
  videoSec?: number;
  createdAt: number;
}
