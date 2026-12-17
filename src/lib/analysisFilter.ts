import type { Zone } from "../types";
import type { ShotFilter } from "./stats";

/** Vrijednost u padajućem izborniku: "" = svi, "?" = nepoznat / bez vratara. */
export const ALL = "";
export const UNKNOWN = "?";

/** Što je korisnik odabrao u filterima (sve su to tekstovi iz <select> elemenata). */
export interface FilterSelection {
  half: string;
  shooter: string;
  keeper: string;
  zone: string;
}

export const NO_SELECTION: FilterSelection = {
  half: ALL,
  shooter: ALL,
  keeper: ALL,
  zone: ALL,
};

export function toShotFilter(sel: FilterSelection): ShotFilter {
  return {
    half: sel.half === ALL ? undefined : sel.half === "2" ? 2 : 1,
    shooterId:
      sel.shooter === ALL
        ? undefined
        : sel.shooter === UNKNOWN
          ? null
          : sel.shooter,
    goalkeeperId:
      sel.keeper === ALL
        ? undefined
        : sel.keeper === UNKNOWN
          ? null
          : sel.keeper,
    zone: sel.zone === ALL ? undefined : (sel.zone as Zone),
  };
}

export function hasFilter(sel: FilterSelection): boolean {
  return (
    sel.half !== ALL ||
    sel.shooter !== ALL ||
    sel.keeper !== ALL ||
    sel.zone !== ALL
  );
}
