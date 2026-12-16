import type { Outcome, Situation, ShotType } from "../types";

export const OUTCOMES: Outcome[] = [
  "gol",
  "obrana",
  "blokada",
  "pored",
  "stativa",
];

export const OUTCOME_LABELS: Record<Outcome, string> = {
  gol: "Gol",
  obrana: "Obrana",
  blokada: "Blokada",
  pored: "Pored",
  stativa: "Stativa",
};

/** Boje točkica na terenu (teren je tamnoplav, pa su svijetle). */
export const OUTCOME_COLORS: Record<Outcome, string> = {
  gol: "#ff5547",
  obrana: "#3ed17f",
  blokada: "#b28dff",
  pored: "#c3ccd3",
  stativa: "#ffd166",
};

export const SITUATION_LABELS: Record<Situation, string> = {
  jednako: "Jednako",
  visak: "Protivnik u višku",
  manjak: "Protivnik u manjku",
  prazan_gol: "Prazan gol",
};

export const SHOT_TYPE_LABELS: Record<ShotType, string> = {
  vanjski: "Vanjski",
  krilo: "Krilo",
  pivot: "Pivot",
  probijanje: "Probijanje",
  kontra: "Kontra",
  sedmerac: "Sedmerac",
};
