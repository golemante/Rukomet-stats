import type { Zone } from "../types";

/** Dimenzije u metrima. */
export const COURT = {
  /** Naša polovica terena: 20 m široko (x), 20 m duboko (y). */
  width: 20,
  depth: 20,
  goalWidth: 3,
  goalHeight: 2,
  goalAreaRadius: 6, // linija gola prostora (6 m)
  freeThrowRadius: 9, // linija slobodnog bacanja (9 m)
  penaltyY: 7, // sedmerac
} as const;

export interface Point {
  x: number;
  y: number;
}

/** Granice zona (metri / stupnjevi). Sve na jednom mjestu radi lakše izmjene. */
export const ZONE_CONFIG = {
  wingMinAngle: 60, // od ovog kuta nadalje je krilo
  wingMaxDistance: 10.5,
  closeMaxDistance: 7.5, // "blizu": pivot, probijanje
  outerMaxDistance: 11.5, // iznad ovoga je daleki šut
  centerMaxAngle: 20, // srednji vanjski
} as const;

export const ZONE_LABELS: Record<Zone, string> = {
  krilo_l: "Lijevo krilo",
  krilo_d: "Desno krilo",
  blizu: "Blizu (6 m)",
  vanjski_l: "Lijevi vanjski",
  vanjski_s: "Srednji vanjski",
  vanjski_d: "Desni vanjski",
  daleki: "Daleki šut",
};

/** Ograniči točku na našu polovicu terena. */
export function clampToHalfCourt(p: Point): Point {
  const half = COURT.width / 2;
  return {
    x: Math.min(half, Math.max(-half, p.x)),
    y: Math.min(COURT.depth, Math.max(0, p.y)),
  };
}

/** Udaljenost od sredine gola (metri). */
export function distanceToGoal(p: Point): number {
  return Math.hypot(p.x, p.y);
}

/** Kut od osi gola u stupnjevima: 0 = ravno ispred gola, 90 = na liniji gola. */
export function angleFromAxis(p: Point): number {
  return (Math.atan2(Math.abs(p.x), p.y) * 180) / Math.PI;
}

/** Zrcaljenje lijevo/desno (za slučaj da osoba gleda teren s druge strane). */
export function mirrorX(p: Point): Point {
  return { x: -p.x, y: p.y };
}

/** Odredi zonu iz koordinata. */
export function zoneOf(p: Point): Zone {
  const d = distanceToGoal(p);
  const theta = angleFromAxis(p);
  const c = ZONE_CONFIG;

  if (theta >= c.wingMinAngle && d <= c.wingMaxDistance) {
    return p.x < 0 ? "krilo_l" : "krilo_d";
  }
  if (theta < c.wingMinAngle) {
    if (d <= c.closeMaxDistance) return "blizu";
    if (d <= c.outerMaxDistance) {
      if (theta <= c.centerMaxAngle) return "vanjski_s";
      return p.x < 0 ? "vanjski_l" : "vanjski_d";
    }
  }
  return "daleki";
}

// ---------------------------------------------------------------------
// Pretvorba metri <-> prikaz (SVG).
// Gol je na VRHU ekrana, pogled kao s TV prijenosa (iza šutera):
//   viewX = (x + 10) * scale   (lijevo na ekranu = negativan x)
//   viewY = y * scale          (gol na y = 0, dolje je dalje od gola)
// ---------------------------------------------------------------------

export function metersToView(p: Point, scale: number): Point {
  return {
    x: (p.x + COURT.width / 2) * scale,
    y: p.y * scale,
  };
}

/** Obrnuto: iz piksela prikaza u metre (rezultat je ograničen na teren). */
export function viewToMeters(v: Point, scale: number): Point {
  return clampToHalfCourt({
    x: v.x / scale - COURT.width / 2,
    y: v.y / scale,
  });
}
