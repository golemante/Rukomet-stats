import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteMatch } from "../db";
import { formatDate, formatShots } from "../lib/matchForm";
import type { Match } from "../types";
import "./MatchPages.css";

export default function MatchListPage() {
  const rows = useLiveQuery(async () => {
    const matches = await db.matches.toArray();
    const withCounts = await Promise.all(
      matches.map(async (match) => ({
        match,
        shotCount: await db.shots.where("matchId").equals(match.id).count(),
      })),
    );
    // Najnovije prvo; za isti datum (turniri) odlučuje vrijeme unosa.
    return withCounts.sort(
      (a, b) =>
        b.match.date.localeCompare(a.match.date) ||
        b.match.createdAt - a.match.createdAt,
    );
  }, []);

  async function remove(match: Match, shotCount: number) {
    const text =
      shotCount > 0
        ? `Obrisati utakmicu protiv „${match.opponentName}” i svih ${formatShots(shotCount)}? Ovo se ne može poništiti.`
        : `Obrisati utakmicu protiv „${match.opponentName}”?`;
    if (window.confirm(text)) await deleteMatch(match.id);
  }

  return (
    <main className="page">
      <header className="page-head">
        <h1>Rukomet statistika</h1>
        <Link to="/nova" className="btn-primary">
          Nova utakmica
        </Link>
      </header>

      {rows === undefined ? (
        <p className="muted">Učitavanje…</p>
      ) : rows.length === 0 ? (
        <p className="empty">
          Još nema utakmica. Dodaj prvu pa upiši protivnikove igrače i naše
          vratare.
        </p>
      ) : (
        <ul className="matches">
          {rows.map(({ match, shotCount }) => (
            <li key={match.id} className="match-card">
              <Link to={`/utakmica/${match.id}`} className="match-main">
                <strong>{match.opponentName}</strong>
                <span className="muted">
                  {formatDate(match.date)} · {formatShots(shotCount)}
                </span>
              </Link>
              <Link to={`/utakmica/${match.id}/analiza`} className="btn-ghost">
                Analiza
              </Link>
              <Link to={`/utakmica/${match.id}/uredi`} className="btn-ghost">
                Uredi
              </Link>
              <button
                className="btn-ghost"
                onClick={() => void remove(match, shotCount)}
              >
                Obriši
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
