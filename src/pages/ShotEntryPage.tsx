import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import CourtView from "../components/CourtView";
import GoalGrid from "../components/GoalGrid";
import {
  addShot,
  db,
  deleteShot,
  getShotsForMatch,
  newId,
  updateMatch,
  updateShot,
} from "../db";
import {
  COURT,
  distanceToGoal,
  zoneOf,
  ZONE_LABELS,
  type Point,
} from "../lib/geometry";
import {
  draftToFields,
  isDraftComplete,
  needsGoalCell,
  type Draft,
} from "../lib/entry";
import {
  OUTCOMES,
  OUTCOME_COLORS,
  OUTCOME_LABELS,
  SITUATION_LABELS,
} from "../lib/labels";
import { useWakeLock } from "../lib/useWakeLock";
import type { Match, Player, Shot, Situation } from "../types";
import "./ShotEntryPage.css";

const NO_SHOTS: Shot[] = [];
const EMPTY_DRAFT: Draft = { shooterId: undefined };

export default function ShotEntryPage() {
  const { id = "" } = useParams();
  // undefined = još se učitava, null = utakmica ne postoji
  const match = useLiveQuery(
    async () => (await db.matches.get(id)) ?? null,
    [id],
  );
  const shots = useLiveQuery(() => getShotsForMatch(id), [id]) ?? NO_SHOTS;

  if (match === undefined) return <p className="entry-msg">Učitavanje…</p>;
  if (match === null) {
    return (
      <div className="entry-msg">
        <p>Utakmica nije pronađena.</p>
        <Link to="/">Natrag na popis</Link>
      </div>
    );
  }
  return <ShotEntry match={match} shots={shots} />;
}

function playerLabel(p: Player): string {
  return p.name ? `${p.number} ${p.name}` : `${p.number}`;
}

function ShotEntry({ match, shots }: { match: Match; shots: Shot[] }) {
  useWakeLock();

  // Stalne postavke (zaglavlje)
  const [half, setHalf] = useState<1 | 2>(1);
  const [mirror, setMirror] = useState(false);
  const [situation, setSituation] = useState<Situation>("jednako");
  const [goalkeeperId, setGoalkeeperId] = useState<string | undefined>(
    match.goalkeepers[0]?.id,
  );

  // Šut koji se trenutno unosi
  const [pending, setPending] = useState<Point | null>(null);
  const [penalty, setPenalty] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: string; text: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [newNumber, setNewNumber] = useState("");

  const saving = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const roster = [...match.opponentRoster].sort((a, b) => a.number - b.number);
  const playersById = new Map(match.opponentRoster.map((p) => [p.id, p]));
  const showGrid = draft.outcome !== undefined && needsGoalCell(draft.outcome);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (showGrid) gridRef.current?.scrollIntoView({ block: "nearest" });
  }, [showGrid]);

  function shooterText(shooterId?: string): string {
    const p = shooterId ? playersById.get(shooterId) : undefined;
    return p ? `#${playerLabel(p)}` : "Nepoznat";
  }

  function describe(s: Shot): string {
    return `${shooterText(s.shooterId)} · ${OUTCOME_LABELS[s.outcome]} · ${ZONE_LABELS[zoneOf(s)]}`;
  }

  /** Strane se mijenjaju u drugom poluvremenu, pa i pogled na teren: zrcalimo automatski. */
  function changeHalf(h: 1 | 2) {
    if (h === half) return;
    setHalf(h);
    setMirror((m) => !m);
  }

  function closeSheet() {
    setPending(null);
    setPenalty(false);
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setAdding(false);
    setNewNumber("");
  }

  function pickPoint(p: Point) {
    if (!pending) setDraft(EMPTY_DRAFT);
    setPending(p);
    setPenalty(false);
  }

  function openPenalty() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setPending({ x: 0, y: COURT.penaltyY });
    setPenalty(true);
  }

  /** Mijenja draft i sam sprema šut čim su sva obavezna polja ispunjena (osim pri ispravku). */
  async function changeDraft(next: Draft) {
    setDraft(next);
    if (editingId || !pending || saving.current || !isDraftComplete(next))
      return;
    saving.current = true;
    try {
      const fields = draftToFields(pending, next, penalty);
      const saved = await addShot({
        matchId: match.id,
        half,
        situation,
        goalkeeperId,
        ...fields,
      });
      setToast({ id: saved.id, text: describe(saved) });
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  async function saveEdit() {
    if (!editingId || !pending || !isDraftComplete(draft)) return;
    await updateShot(editingId, draftToFields(pending, draft, penalty));
    closeSheet();
  }

  function startEdit(s: Shot) {
    setToast(null);
    setPending({ x: s.x, y: s.y });
    setPenalty(s.shotType === "sedmerac");
    setEditingId(s.id);
    setDraft({
      shooterId: s.shooterId ?? null,
      outcome: s.outcome,
      goalCell:
        s.goalCol !== undefined && s.goalRow !== undefined
          ? { col: s.goalCol, row: s.goalRow }
          : undefined,
    });
  }

  async function removeShot(s: Shot) {
    if (window.confirm(`Obrisati šut (${describe(s)})?`))
      await deleteShot(s.id);
  }

  async function addPlayer() {
    const n = Number.parseInt(newNumber, 10);
    if (!Number.isInteger(n) || n < 0 || n > 99) return;
    const existing = match.opponentRoster.find((p) => p.number === n);
    if (existing) {
      setNewNumber("");
      setAdding(false);
      await changeDraft({ ...draft, shooterId: existing.id });
      return;
    }
    const p: Player = { id: newId(), number: n };
    await updateMatch(match.id, {
      opponentRoster: [...match.opponentRoster, p],
    });
    setNewNumber("");
    setAdding(false);
    await changeDraft({ ...draft, shooterId: p.id });
  }

  const recent = shots.slice(-10).reverse();

  return (
    <div className="entry">
      <header className="entry-head">
        <div className="entry-row">
          <Link to="/" className="back" aria-label="Natrag na popis">
            ←
          </Link>
          <strong className="title">{match.opponentName}</strong>
          <span className="muted">{shots.length} šuteva</span>
          <Link to={`/utakmica/${match.id}/analiza`} className="btn-ghost">
            Analiza
          </Link>
        </div>
        <div className="entry-row">
          <div className="seg" role="group" aria-label="Poluvrijeme">
            {([1, 2] as const).map((h) => (
              <button
                key={h}
                className={half === h ? "on" : ""}
                aria-pressed={half === h}
                onClick={() => changeHalf(h)}
              >
                {h}. pol.
              </button>
            ))}
          </div>
          <button
            className={mirror ? "toggle on" : "toggle"}
            aria-pressed={mirror}
            onClick={() => setMirror((m) => !m)}
          >
            Zrcali
          </button>
          <button className="toggle" onClick={openPenalty}>
            7 m
          </button>
        </div>
        <div className="entry-row">
          <select
            value={situation}
            onChange={(e) => setSituation(e.target.value as Situation)}
            aria-label="Brojčano stanje"
          >
            {Object.entries(SITUATION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {match.goalkeepers.length > 0 && (
            <select
              value={goalkeeperId ?? ""}
              onChange={(e) => setGoalkeeperId(e.target.value || undefined)}
              aria-label="Vratar u golu"
            >
              {match.goalkeepers.map((g) => (
                <option key={g.id} value={g.id}>
                  Vratar: {playerLabel(g)}
                </option>
              ))}
            </select>
          )}
        </div>
      </header>

      <div className="court-wrap">
        <CourtView
          shots={shots}
          pending={pending}
          mirror={mirror}
          highlightId={editingId}
          onPick={pickPoint}
        />
      </div>

      {!pending && (
        <section className="recent" aria-label="Zadnji šutevi">
          {recent.length === 0 ? (
            <p className="muted">
              Dodirni teren tamo odakle je protivnik šutirao.
            </p>
          ) : (
            <ul>
              {recent.map((s, i) => (
                <li key={s.id}>
                  <span
                    className="dot"
                    style={{ background: OUTCOME_COLORS[s.outcome] }}
                  />
                  <span className="grow">
                    <span className="num">{shots.length - i}.</span>{" "}
                    {describe(s)}
                  </span>
                  <button className="btn-ghost" onClick={() => startEdit(s)}>
                    Ispravi
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() => void removeShot(s)}
                  >
                    Obriši
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {pending && (
        <section className="sheet" aria-label="Unos šuta">
          <div className="sheet-head">
            <strong>{ZONE_LABELS[zoneOf(pending)]}</strong>
            <span className="muted">
              {distanceToGoal(pending).toFixed(1).replace(".", ",")} m
              {penalty ? " · sedmerac" : ""}
            </span>
            <button className="btn-ghost" onClick={closeSheet}>
              Odustani
            </button>
          </div>

          <h2>Tko šuta</h2>
          <div className="roster">
            {roster.map((p) => (
              <button
                key={p.id}
                className={draft.shooterId === p.id ? "chip on" : "chip"}
                title={p.name}
                onClick={() => void changeDraft({ ...draft, shooterId: p.id })}
              >
                <b>{p.number}</b>
                <small>{p.name ?? ""}</small>
              </button>
            ))}
            <button
              className={draft.shooterId === null ? "chip on" : "chip"}
              onClick={() => void changeDraft({ ...draft, shooterId: null })}
            >
              <b>?</b>
              <small>nepoznat</small>
            </button>
            <button
              className="chip"
              onClick={() => setAdding((a) => !a)}
              aria-expanded={adding}
            >
              <b>+</b>
              <small>novi</small>
            </button>
          </div>
          {adding && (
            <div className="addplayer">
              <input
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                placeholder="Broj dresa"
                value={newNumber}
                onChange={(e) => setNewNumber(e.target.value)}
                aria-label="Broj dresa novog igrača"
              />
              <button className="btn-primary" onClick={() => void addPlayer()}>
                Dodaj
              </button>
            </div>
          )}

          <h2>Ishod</h2>
          <div className="outcomes">
            {OUTCOMES.map((o) => (
              <button
                key={o}
                className={draft.outcome === o ? "outcome on" : "outcome"}
                style={{ "--c": OUTCOME_COLORS[o] } as CSSProperties}
                aria-pressed={draft.outcome === o}
                onClick={() => void changeDraft({ ...draft, outcome: o })}
              >
                {OUTCOME_LABELS[o]}
              </button>
            ))}
          </div>

          {showGrid && (
            <div ref={gridRef}>
              <h2>Gdje u golu</h2>
              <GoalGrid
                value={draft.goalCell}
                mirror={mirror}
                onChange={(goalCell) =>
                  void changeDraft({ ...draft, goalCell })
                }
              />
            </div>
          )}

          {editingId && (
            <button
              className="btn-primary wide"
              disabled={!isDraftComplete(draft)}
              onClick={() => void saveEdit()}
            >
              Spremi izmjene
            </button>
          )}
        </section>
      )}

      {toast && !pending && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          <button
            onClick={() => {
              void deleteShot(toast.id);
              setToast(null);
            }}
          >
            Poništi
          </button>
        </div>
      )}
    </div>
  );
}
