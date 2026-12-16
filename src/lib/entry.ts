import type { Outcome, Shot, ShotType } from "../types";
import { zoneOf, type Point } from "./geometry";

/** Ishodi za koje bilježimo i mjesto u golu. */
export function needsGoalCell(outcome: Outcome): boolean {
  return outcome === "gol" || outcome === "obrana" || outcome === "stativa";
}

/** Vrsta šuta izvedena iz položaja (korisnik je ne mora birati). */
export function inferShotType(p: Point): ShotType {
  const zone = zoneOf(p);
  if (zone === "krilo_l" || zone === "krilo_d") return "krilo";
  if (zone === "blizu") return "pivot"; // probijanje se ovdje ne razlikuje
  return "vanjski";
}

export interface GoalCell {
  col: 0 | 1 | 2;
  row: 0 | 1 | 2;
}

/** Što je korisnik do sada odabrao u donjem panelu. */
export interface Draft {
  /** undefined = nije odabrano, null = nepoznat šuter, string = id igrača. */
  shooterId: string | null | undefined;
  outcome?: Outcome;
  goalCell?: GoalCell;
}

export function isDraftComplete(d: Draft): boolean {
  if (d.shooterId === undefined || !d.outcome) return false;
  return !needsGoalCell(d.outcome) || d.goalCell !== undefined;
}

export type ShotFields = Pick<
  Shot,
  "x" | "y" | "shooterId" | "outcome" | "goalCol" | "goalRow" | "shotType"
>;

/** Pretvara završen draft u polja šuta. */
export function draftToFields(
  point: Point,
  draft: Draft,
  penalty: boolean,
): ShotFields {
  const outcome = draft.outcome;
  if (!outcome) throw new Error("Ishod nije odabran");
  const cell = needsGoalCell(outcome) ? draft.goalCell : undefined;
  return {
    x: point.x,
    y: point.y,
    shooterId: draft.shooterId ?? undefined,
    outcome,
    goalCol: cell?.col,
    goalRow: cell?.row,
    shotType: penalty ? "sedmerac" : inferShotType(point),
  };
}
