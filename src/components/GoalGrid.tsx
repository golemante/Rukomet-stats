import type { GoalCell } from "../lib/entry";

interface Props {
  value?: GoalCell;
  /** Ako je teren zrcaljen, zrcalimo i gol, da lijevo na ekranu ostane lijevo na terenu. */
  mirror: boolean;
  onChange: (cell: GoalCell) => void;
}

const ROW_NAMES = ["gore", "sredina", "dolje"];
const COL_NAMES = ["lijevo", "sredina", "desno"];
const ROWS = [0, 1, 2] as const;
const COLS = [0, 1, 2] as const;

/** Gol 3 x 3, gledan kao s TV prijenosa (iza šutera). */
export default function GoalGrid({ value, mirror, onChange }: Props) {
  return (
    <div className="goal-grid" role="group" aria-label="Mjesto u golu">
      {ROWS.map((row) =>
        COLS.map((displayCol) => {
          const col = (mirror ? 2 - displayCol : displayCol) as 0 | 1 | 2;
          const on = value?.col === col && value?.row === row;
          return (
            <button
              key={`${row}-${displayCol}`}
              type="button"
              className={on ? "goal-cell on" : "goal-cell"}
              aria-pressed={on}
              aria-label={`${ROW_NAMES[row]}, ${COL_NAMES[col]}`}
              onClick={() => onChange({ col, row })}
            />
          );
        }),
      )}
    </div>
  );
}
