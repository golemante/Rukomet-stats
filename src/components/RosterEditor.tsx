import { useRef, useState, type KeyboardEvent } from "react";
import { newId } from "../db";
import { parseJersey, rosterErrors, type PlayerDraft } from "../lib/matchForm";

interface Props {
  title: string;
  hint?: string;
  drafts: PlayerDraft[];
  onChange: (drafts: PlayerDraft[]) => void;
  /** id igrača -> broj zabilježenih šuteva. Takvi se igrači ne mogu ukloniti. */
  usage?: ReadonlyMap<string, number>;
}

/** Uređivač popisa igrača (broj + ime). Ime nije obavezno, brojevi se ne smiju ponavljati. */
export default function RosterEditor({
  title,
  hint,
  drafts,
  onChange,
  usage,
}: Props) {
  const [newNumber, setNewNumber] = useState("");
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const errors = rosterErrors(drafts);

  function patch(id: string, change: Partial<PlayerDraft>) {
    onChange(drafts.map((d) => (d.id === id ? { ...d, ...change } : d)));
  }

  function remove(id: string) {
    onChange(drafts.filter((d) => d.id !== id));
  }

  function add() {
    const n = parseJersey(newNumber);
    if (n === null) {
      setAddError("Unesi broj dresa (0–99).");
      numberRef.current?.focus();
      return;
    }
    if (drafts.some((d) => parseJersey(d.number) === n)) {
      setAddError(`Broj ${n} već postoji.`);
      numberRef.current?.focus();
      return;
    }
    onChange([
      ...drafts,
      { id: newId(), number: String(n), name: newName.trim() },
    ]);
    setNewNumber("");
    setNewName("");
    setAddError(null);
    numberRef.current?.focus();
  }

  // Enter u poljima za dodavanje dodaje igrača, a ne šalje cijelu formu.
  function onAddKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    }
  }

  return (
    <section className="roster-editor" aria-label={title}>
      <h2>
        {title} <span className="muted">({drafts.length})</span>
      </h2>
      {hint && <p className="muted">{hint}</p>}

      {drafts.length > 0 && (
        <ul className="roster-rows">
          {drafts.map((d) => {
            const error = errors.get(d.id);
            const used = usage?.get(d.id) ?? 0;
            return (
              <li
                key={d.id}
                className={error ? "roster-row bad" : "roster-row"}
              >
                <input
                  className="num"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={2}
                  value={d.number}
                  onChange={(e) => patch(d.id, { number: e.target.value })}
                  aria-label="Broj dresa"
                  aria-invalid={error !== undefined}
                />
                <input
                  value={d.name}
                  placeholder="Ime (nije obavezno)"
                  autoComplete="off"
                  onChange={(e) => patch(d.id, { name: e.target.value })}
                  aria-label="Ime igrača"
                />
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={used > 0}
                  onClick={() => remove(d.id)}
                >
                  Ukloni
                </button>
                {used > 0 && (
                  <span className="muted">
                    Broj šuteva: {used} · ne može se ukloniti.
                  </span>
                )}
                {error && (
                  <p className="field-error" role="alert">
                    {error}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="roster-add">
        <input
          ref={numberRef}
          className="num"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          placeholder="Br."
          value={newNumber}
          onChange={(e) => setNewNumber(e.target.value)}
          onKeyDown={onAddKey}
          aria-label="Broj dresa novog igrača"
        />
        <input
          placeholder="Ime (nije obavezno)"
          autoComplete="off"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={onAddKey}
          aria-label="Ime novog igrača"
        />
        <button type="button" className="btn-primary" onClick={add}>
          Dodaj
        </button>
        {addError && (
          <p className="field-error" role="alert">
            {addError}
          </p>
        )}
      </div>
    </section>
  );
}
