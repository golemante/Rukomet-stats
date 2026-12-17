import type { MouseEvent } from "react";
import type { Shot } from "../types";
import { COURT, mirrorX, viewToMeters, type Point } from "../lib/geometry";
import { OUTCOME_COLORS } from "../lib/labels";

interface Props {
  shots: Shot[];
  pending?: Point | null;
  /** Zrcali lijevo/desno (kad osoba gleda teren s druge strane). */
  mirror: boolean;
  highlightId?: string | null;
  /** Bez ovoga je teren samo za gledanje (analiza). */
  onPick?: (p: Point) => void;
}

const W = COURT.width;
const HALF = W / 2;
const POST = COURT.goalWidth / 2; // 1,5 m
const R6 = COURT.goalAreaRadius;
const R9 = COURT.freeThrowRadius;

/** Metri (kanonski okvir) -> koordinate SVG-a (jedinica = 1 m, x = 0 je lijevi rub terena). */
function toSvg(p: Point, mirror: boolean): Point {
  const q = mirror ? mirrorX(p) : p;
  return { x: q.x + HALF, y: q.y };
}

/** Linija koja obilazi gol na udaljenosti r: dvije četvrtine kruga + ravni dio. */
function lineAround(r: number): string {
  const right = HALF + POST;
  const left = HALF - POST;
  return `M ${right + r} 0 A ${r} ${r} 0 0 1 ${right} ${r} L ${left} ${r} A ${r} ${r} 0 0 1 ${left - r} 0`;
}

export default function CourtView({
  shots,
  pending = null,
  mirror,
  highlightId,
  onPick,
}: Props) {
  function handleClick(e: MouseEvent<SVGSVGElement>) {
    if (!onPick) return;
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      ctm.inverse(),
    );
    const m = viewToMeters({ x: pt.x, y: pt.y }, 1); // ograničeno na teren
    onPick(mirror ? mirrorX(m) : m);
  }

  const pendingSvg = pending ? toSvg(pending, mirror) : null;

  return (
    <svg
      className="court"
      viewBox={`-0.5 -1.3 ${W + 1} ${COURT.depth + 1.8}`}
      onClick={handleClick}
      role="img"
      aria-label={
        onPick
          ? "Naša polovica terena. Dodirni mjesto s kojeg je protivnik šutirao."
          : "Naša polovica terena s označenim šutevima protivnika."
      }
    >
      <rect x={0} y={0} width={W} height={COURT.depth} fill="var(--floor)" />
      <path d={`${lineAround(R6)} Z`} fill="var(--floor-area)" />
      <path
        d={lineAround(R6)}
        fill="none"
        stroke="var(--lines)"
        strokeWidth={0.12}
      />
      <path
        d={lineAround(R9)}
        fill="none"
        stroke="var(--lines)"
        strokeWidth={0.12}
        strokeDasharray="0.6 0.4"
      />
      <line
        x1={HALF - 0.5}
        y1={COURT.penaltyY}
        x2={HALF + 0.5}
        y2={COURT.penaltyY}
        stroke="var(--lines)"
        strokeWidth={0.12}
      />
      <path
        d={`M 0 0 L 0 ${COURT.depth} L ${W} ${COURT.depth} L ${W} 0`}
        fill="none"
        stroke="var(--lines)"
        strokeWidth={0.15}
      />
      <line
        x1={0}
        y1={0}
        x2={W}
        y2={0}
        stroke="var(--lines)"
        strokeWidth={0.15}
      />
      <rect
        x={HALF - POST}
        y={-0.9}
        width={COURT.goalWidth}
        height={0.9}
        fill="var(--goal)"
      />

      {shots.map((s) => {
        const c = toSvg(s, mirror);
        const hi = s.id === highlightId;
        return (
          <circle
            key={s.id}
            cx={c.x}
            cy={c.y}
            r={hi ? 0.55 : 0.42}
            fill={OUTCOME_COLORS[s.outcome]}
            stroke={hi ? "var(--ink)" : "#fff"}
            strokeWidth={hi ? 0.18 : 0.1}
          />
        );
      })}

      {pendingSvg && (
        <g>
          <circle
            cx={pendingSvg.x}
            cy={pendingSvg.y}
            r={0.85}
            fill="none"
            stroke="#fff"
            strokeWidth={0.18}
          />
          <circle cx={pendingSvg.x} cy={pendingSvg.y} r={0.16} fill="#fff" />
        </g>
      )}
    </svg>
  );
}
