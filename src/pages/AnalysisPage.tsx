import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import CourtView from "../components/CourtView";
import { db, getShotsForMatch } from "../db";
import {
  ALL,
  NO_SELECTION,
  UNKNOWN,
  hasFilter,
  toShotFilter,
  type FilterSelection,
} from "../lib/analysisFilter";
import { ZONE_LABELS } from "../lib/geometry";
import { OUTCOMES, OUTCOME_COLORS, OUTCOME_LABELS } from "../lib/labels";
import { formatShots } from "../lib/matchForm";
import {
  ZONE_ORDER,
  efficiency,
  filterShots,
  formatRate,
  goalGridStats,
  savePct,
  statsByGoalkeeper,
  statsByShooter,
  statsByZone,
  tally,
} from "../lib/stats";
import type { Match, Player, Shot } from "../types";
import "./AnalysisPage.css";

export default function AnalysisPage() {
  const { id = "" } = useParams();
  // undefined = još se učitava, null = utakmica ne postoji
  const match = useLiveQuery(
    async () => (await db.matches.get(id)) ?? null,
    [id],
  );
  const shots = useLiveQuery(() => getShotsForMatch(id), [id]);

  if (match === undefined || shots === undefined) {
    return <p className="page muted">Učitavanje…</p>;
  }
  if (match === null) {
    return (
      <main className="page">
        <p>Utakmica nije pronađena.</p>
        <Link to="/">Natrag na popis</Link>
      </main>
    );
  }
  return <Analysis match={match} shots={shots} />;
}

function playerLabel(p: Player): string {
  return p.name ? `${p.number} ${p.name}` : `${p.number}`;
}

function Analysis({ match, shots }: { match: Match; shots: Shot[] }) {
  const [sel, setSel] = useState<FilterSelection>(NO_SELECTION);
  const filter = toShotFilter(sel);

  // Svaka tablica ignorira svoj filter, da uvijek pokazuje sve zone, šutere i vratare.
  const visible = filterShots(shots, filter);
  const forZones = filterShots(shots, { ...filter, zone: undefined });
  const forShooters = filterShots(shots, { ...filter, shooterId: undefined });
  const forKeepers = filterShots(shots, { ...filter, goalkeeperId: undefined });

  const total = tally(visible);
  const zoneRows = statsByZone(forZones);
  const shooterRows = statsByShooter(forShooters, match.opponentRoster);
  const keeperRows = statsByGoalkeeper(forKeepers, match.goalkeepers);
  const grid = goalGridStats(visible);
  const maxGoals = Math.max(1, ...grid.cells.flat().map((c) => c.goals));

  const roster = [...match.opponentRoster].sort((a, b) => a.number - b.number);
  const keepers = [...match.goalkeepers].sort((a, b) => a.number - b.number);

  function change(patch: Partial<FilterSelection>) {
    setSel((s) => ({ ...s, ...patch }));
  }

  return (
    <main className="page analysis">
      <header className="page-head">
        <div>
          <h1>{match.opponentName}</h1>
          <span className="muted">Analiza · {formatShots(shots.length)}</span>
        </div>
        <Link to={`/utakmica/${match.id}`} className="btn-ghost">
          Unos šuteva
        </Link>
      </header>

      <nav className="crumbs">
        <Link to="/">← Popis utakmica</Link>
      </nav>

      {shots.length === 0 ? (
        <p className="empty">
          Još nema unesenih šuteva. Unesi ih na ekranu za unos pa se vrati
          ovdje.
        </p>
      ) : (
        <>
          <section className="filters" aria-label="Filteri">
            <select
              value={sel.half}
              onChange={(e) => change({ half: e.target.value })}
              aria-label="Poluvrijeme"
            >
              <option value={ALL}>Oba poluvremena</option>
              <option value="1">1. poluvrijeme</option>
              <option value="2">2. poluvrijeme</option>
            </select>
            <select
              value={sel.shooter}
              onChange={(e) => change({ shooter: e.target.value })}
              aria-label="Šuter"
            >
              <option value={ALL}>Svi šuteri</option>
              {roster.map((p) => (
                <option key={p.id} value={p.id}>
                  #{playerLabel(p)}
                </option>
              ))}
              <option value={UNKNOWN}>Nepoznat šuter</option>
            </select>
            <select
              value={sel.keeper}
              onChange={(e) => change({ keeper: e.target.value })}
              aria-label="Vratar"
            >
              <option value={ALL}>Svi vratari</option>
              {keepers.map((g) => (
                <option key={g.id} value={g.id}>
                  Vratar #{playerLabel(g)}
                </option>
              ))}
              <option value={UNKNOWN}>Bez upisanog vratara</option>
            </select>
            <select
              value={sel.zone}
              onChange={(e) => change({ zone: e.target.value })}
              aria-label="Zona"
            >
              <option value={ALL}>Sve zone</option>
              {ZONE_ORDER.map((z) => (
                <option key={z} value={z}>
                  {ZONE_LABELS[z]}
                </option>
              ))}
            </select>
          </section>

          {hasFilter(sel) && (
            <p className="filter-note">
              Prikazano {visible.length} od {shots.length} šuteva.{" "}
              <button
                className="btn-ghost"
                onClick={() => setSel(NO_SELECTION)}
              >
                Poništi filtre
              </button>
            </p>
          )}

          {visible.length === 0 ? (
            <p className="empty">
              Nijedan šut ne odgovara odabranim filterima.
            </p>
          ) : (
            <>
              <section aria-label="Sažetak">
                <div className="tiles">
                  <Tile label="Šutevi" value={total.shots} />
                  <Tile label="Golovi" value={total.goals} />
                  <Tile label="Obrane" value={total.saves} />
                  <Tile label="Blokade" value={total.blocks} />
                  <Tile label="Pored" value={total.wides} />
                  <Tile label="Stative" value={total.posts} />
                </div>
                <p className="summary-line">
                  Učinkovitost napada (golovi / šutevi):{" "}
                  <b>{formatRate(efficiency(total))}</b>
                </p>
                <p className="summary-line">
                  Postotak obrana (obrane / (obrane + golovi)):{" "}
                  <b>{formatRate(savePct(total))}</b>
                </p>
              </section>

              <section aria-label="Shot chart">
                <h2>Odakle se šutira</h2>
                <div className="analysis-court">
                  <CourtView shots={visible} mirror={false} />
                </div>
                <ul className="legend">
                  {OUTCOMES.map((o) => (
                    <li key={o}>
                      <span
                        className="dot"
                        style={{ background: OUTCOME_COLORS[o] }}
                      />
                      {OUTCOME_LABELS[o]}{" "}
                      <span className="muted">{countOutcome(visible, o)}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-label="Po zonama">
                <h2>Po zonama</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Zona</th>
                        <th className="r">Šut.</th>
                        <th className="r">Gol</th>
                        <th className="r">Obr.</th>
                        <th className="r">% golova</th>
                        <th className="r">% obrana</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zoneRows.map((r) => (
                        <tr
                          key={r.zone}
                          className={r.tally.shots === 0 ? "none" : undefined}
                        >
                          <td>{ZONE_LABELS[r.zone]}</td>
                          <td className="r">{r.tally.shots}</td>
                          <td className="r">{r.tally.goals}</td>
                          <td className="r">{r.tally.saves}</td>
                          <td className="r">{formatRate(r.efficiency)}</td>
                          <td className="r">{formatRate(r.savePct)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section aria-label="Po šuterima">
                <h2>Po šuterima</h2>
                {shooterRows.length === 0 ? (
                  <p className="muted">Nema šuteva.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Šuter</th>
                          <th className="r">Šut.</th>
                          <th className="r">Gol</th>
                          <th className="r">Obr.</th>
                          <th className="r">% golova</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shooterRows.map((r) => (
                          <tr key={r.shooterId ?? "nepoznat"}>
                            <td>
                              {r.shooterId === null
                                ? "Nepoznat"
                                : r.player
                                  ? `#${playerLabel(r.player)}`
                                  : "Nepoznat igrač"}
                            </td>
                            <td className="r">{r.tally.shots}</td>
                            <td className="r">{r.tally.goals}</td>
                            <td className="r">{r.tally.saves}</td>
                            <td className="r">{formatRate(r.efficiency)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section aria-label="Po vratarima">
                <h2>Vratari</h2>
                {keeperRows.length === 0 ? (
                  <p className="muted">
                    Nema upisanih vratara. Dodaj ih u uređivanju utakmice.
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Vratar</th>
                          <th className="r">Šut.</th>
                          <th className="r">Gol</th>
                          <th className="r">Obr.</th>
                          <th className="r">% obrana</th>
                        </tr>
                      </thead>
                      <tbody>
                        {keeperRows.map((r) => (
                          <tr
                            key={r.goalkeeperId ?? "bez"}
                            className={r.tally.shots === 0 ? "none" : undefined}
                          >
                            <td>
                              {r.goalkeeperId === null
                                ? "Bez vratara"
                                : r.player
                                  ? `#${playerLabel(r.player)}`
                                  : "Nepoznat"}
                            </td>
                            <td className="r">{r.tally.shots}</td>
                            <td className="r">{r.tally.goals}</td>
                            <td className="r">{r.tally.saves}</td>
                            <td className="r">{formatRate(r.savePct)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section aria-label="Mreža gola">
                <h2>Kamo se šutira u golu</h2>
                <p className="muted">
                  Pogled kao s TV prijenosa, iz perspektive šutera. Tamnije
                  polje = više golova.
                </p>
                <div className="goal-stats">
                  {grid.cells.flat().map((c, i) => (
                    <div
                      key={i}
                      className="goal-stat"
                      style={{
                        background: `rgba(255, 85, 71, ${
                          0.06 + (0.5 * c.goals) / maxGoals
                        })`,
                      }}
                    >
                      <b>
                        {c.goals} gol · {c.saves} obr.
                      </b>
                      <span>{formatRate(c.savePct)}</span>
                      {c.posts > 0 && <small>stativa: {c.posts}</small>}
                    </div>
                  ))}
                </div>
                <p className="muted">
                  Postotak u polju je postotak obrana (obrane / (obrane +
                  golovi)).
                </p>
                {grid.missing > 0 && (
                  <p className="muted">
                    {formatShots(grid.missing)} (gol, obrana ili stativa) nema
                    upisano mjesto u golu pa nije u mreži.
                  </p>
                )}
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="tile">
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

function countOutcome(shots: Shot[], outcome: Shot["outcome"]): number {
  return shots.filter((s) => s.outcome === outcome).length;
}
