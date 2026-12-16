import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import RosterEditor from "../components/RosterEditor";
import { createMatch, db, getShotsForMatch, updateMatch } from "../db";
import {
  draftsToPlayers,
  playerUsage,
  rosterErrors,
  todayIso,
  toDrafts,
  type PlayerDraft,
} from "../lib/matchForm";
import type { Match } from "../types";
import "./MatchPages.css";

/** Ruta /nova (bez id-a) pravi novu utakmicu, a /utakmica/:id/uredi uređuje postojeću. */
export default function MatchFormPage() {
  const { id } = useParams();
  if (id === undefined) return <MatchForm />;
  return <EditMatch id={id} />;
}

function EditMatch({ id }: { id: string }) {
  // undefined = učitava se, null = utakmica ne postoji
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
  return <MatchForm key={match.id} match={match} usage={playerUsage(shots)} />;
}

interface FormProps {
  match?: Match;
  /** Samo pri uređivanju: igrači spomenuti u šutevima ne smiju se ukloniti. */
  usage?: ReadonlyMap<string, number>;
}

function MatchForm({ match, usage }: FormProps) {
  const navigate = useNavigate();
  const [opponentName, setOpponentName] = useState(match?.opponentName ?? "");
  const [date, setDate] = useState(match?.date ?? todayIso());
  const [roster, setRoster] = useState<PlayerDraft[]>(() =>
    toDrafts(match?.opponentRoster ?? []),
  );
  const [keepers, setKeepers] = useState<PlayerDraft[]>(() =>
    toDrafts(match?.goalkeepers ?? []),
  );
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const nameOk = opponentName.trim() !== "";
  const dateOk = date !== "";
  const rostersOk =
    rosterErrors(roster).size === 0 && rosterErrors(keepers).size === 0;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!nameOk || !dateOk || !rostersOk || saving) return;
    setSaving(true);
    setSaveError(null);
    const data = {
      date,
      opponentName: opponentName.trim(),
      opponentRoster: draftsToPlayers(roster),
      goalkeepers: draftsToPlayers(keepers),
    };
    try {
      if (match) {
        await updateMatch(match.id, data);
        navigate("/");
      } else {
        const created = await createMatch(data);
        navigate(`/utakmica/${created.id}`);
      }
    } catch {
      setSaving(false);
      setSaveError("Spremanje nije uspjelo. Pokušaj ponovno.");
    }
  }

  return (
    <main className="page">
      <header className="page-head">
        <h1>{match ? "Uredi utakmicu" : "Nova utakmica"}</h1>
      </header>

      <form onSubmit={(e) => void onSubmit(e)} noValidate>
        <label className="field">
          <span>Protivnik</span>
          <input
            value={opponentName}
            onChange={(e) => setOpponentName(e.target.value)}
            placeholder="Naziv momčadi"
            autoComplete="off"
            autoFocus={!match}
          />
          {tried && !nameOk && (
            <p className="field-error" role="alert">
              Upiši ime protivnika.
            </p>
          )}
        </label>

        <label className="field">
          <span>Datum</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          {tried && !dateOk && (
            <p className="field-error" role="alert">
              Odaberi datum.
            </p>
          )}
        </label>

        <RosterEditor
          title="Igrači protivnika"
          hint="Broj dresa je obavezan, ime nije. Igrače možeš dodati i tijekom unosa."
          drafts={roster}
          onChange={setRoster}
          usage={usage}
        />

        <RosterEditor
          title="Naši vratari"
          drafts={keepers}
          onChange={setKeepers}
          usage={usage}
        />

        {saveError && (
          <p className="field-error" role="alert">
            {saveError}
          </p>
        )}

        <div className="form-actions">
          <Link to="/" className="btn-ghost">
            Odustani
          </Link>
          <button type="submit" className="btn-primary" disabled={saving}>
            {match ? "Spremi izmjene" : "Spremi i unosi šuteve"}
          </button>
        </div>
      </form>
    </main>
  );
}
