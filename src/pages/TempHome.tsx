import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { createMatch, db, newId } from "../db";

// PRIVREMENO: zamjenjuje se Anteinim ekranima iz faze 2 (popis utakmica, nova utakmica).
// Dok ih nema, ovdje se može napraviti probna utakmica i odmah isprobati unos šuta.

const DEMO_NUMBERS = [2, 3, 5, 7, 8, 9, 10, 11, 13, 14, 17, 22];

export default function TempHome() {
  const matches =
    useLiveQuery(
      () => db.matches.orderBy("createdAt").reverse().toArray(),
      [],
    ) ?? [];
  const navigate = useNavigate();

  async function makeDemo() {
    const match = await createMatch({
      date: new Date().toISOString().slice(0, 10),
      opponentName: "Probni protivnik",
      opponentRoster: DEMO_NUMBERS.map((number) => ({ id: newId(), number })),
      goalkeepers: [
        { id: newId(), number: 1, name: "Vratar 1" },
        { id: newId(), number: 12, name: "Vratar 2" },
      ],
    });
    navigate(`/utakmica/${match.id}`);
  }

  return (
    <main className="entry-msg">
      <h1>Rukomet statistika</h1>
      <p>Privremeni početni ekran.</p>
      <button className="btn-primary" onClick={() => void makeDemo()}>
        Napravi probnu utakmicu
      </button>
      <ul className="match-list">
        {matches.map((m) => (
          <li key={m.id}>
            <Link to={`/utakmica/${m.id}`}>
              {m.opponentName} · {m.date}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
