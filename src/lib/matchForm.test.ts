import { describe, it, expect } from "vitest";
import {
  draftsToPlayers,
  formatDate,
  formatShots,
  parseJersey,
  playerUsage,
  rosterErrors,
  todayIso,
  toDrafts,
  type PlayerDraft,
} from "./matchForm";

const d = (id: string, number: string, name = ""): PlayerDraft => ({
  id,
  number,
  name,
});

describe("parseJersey", () => {
  it("prihvaća 0 do 99", () => {
    expect(parseJersey("7")).toBe(7);
    expect(parseJersey(" 10 ")).toBe(10);
    expect(parseJersey("07")).toBe(7);
    expect(parseJersey("0")).toBe(0);
    expect(parseJersey("99")).toBe(99);
  });

  it("odbija sve ostalo", () => {
    for (const bad of ["", " ", "abc", "100", "-1", "1.5", "1a"]) {
      expect(parseJersey(bad)).toBeNull();
    }
  });
});

describe("toDrafts", () => {
  it("sortira po broju i pretvara u tekst", () => {
    const out = toDrafts([
      { id: "b", number: 10, name: "Ivo" },
      { id: "a", number: 2 },
    ]);
    expect(out).toEqual([d("a", "2"), d("b", "10", "Ivo")]);
  });
});

describe("rosterErrors", () => {
  it("nema grešaka za ispravan popis; prazni retci se ignoriraju", () => {
    const errs = rosterErrors([d("a", "1"), d("b", "2", "Ana"), d("c", "")]);
    expect(errs.size).toBe(0);
  });

  it("označava kasniji duplikat broja", () => {
    const errs = rosterErrors([d("a", "7"), d("b", "7", "Drugi")]);
    expect(errs.has("a")).toBe(false);
    expect(errs.get("b")).toBe("Broj 7 već postoji.");
  });

  it("duplikat se prepoznaje i uz razliku u zapisu (07 i 7)", () => {
    expect(rosterErrors([d("a", "7"), d("b", "07")]).has("b")).toBe(true);
  });

  it("ime bez broja je greška", () => {
    expect(rosterErrors([d("a", "", "Ivo")]).has("a")).toBe(true);
  });

  it("neispravan broj je greška", () => {
    expect(rosterErrors([d("a", "abc")]).has("a")).toBe(true);
  });
});

describe("draftsToPlayers", () => {
  it("odbacuje prazne retke, trimira ime, sortira i čuva id", () => {
    const out = draftsToPlayers([
      d("b", "10", "  Ivo  "),
      d("x", ""),
      d("a", "2"),
    ]);
    expect(out).toEqual([
      { id: "a", number: 2 },
      { id: "b", number: 10, name: "Ivo" },
    ]);
  });

  it("bez imena nema ni ključa name", () => {
    const [p] = draftsToPlayers([d("a", "2")]);
    expect(p).not.toHaveProperty("name");
  });

  it("baca grešku za neispravan broj", () => {
    expect(() => draftsToPlayers([d("a", "abc")])).toThrow();
  });
});

describe("playerUsage", () => {
  it("broji šutere i vratare", () => {
    const usage = playerUsage([
      { shooterId: "s1", goalkeeperId: "g1" },
      { shooterId: "s1", goalkeeperId: "g1" },
      { shooterId: undefined, goalkeeperId: "g2" },
      { shooterId: "s2" },
    ]);
    expect(usage.get("s1")).toBe(2);
    expect(usage.get("s2")).toBe(1);
    expect(usage.get("g1")).toBe(2);
    expect(usage.get("g2")).toBe(1);
    expect(usage.get("nepoznat")).toBeUndefined();
  });
});

describe("formatShots", () => {
  it("hrvatski oblici množine", () => {
    expect(formatShots(0)).toBe("0 šuteva");
    expect(formatShots(1)).toBe("1 šut");
    expect(formatShots(2)).toBe("2 šuta");
    expect(formatShots(4)).toBe("4 šuta");
    expect(formatShots(5)).toBe("5 šuteva");
    expect(formatShots(11)).toBe("11 šuteva");
    expect(formatShots(12)).toBe("12 šuteva");
    expect(formatShots(14)).toBe("14 šuteva");
    expect(formatShots(21)).toBe("21 šut");
    expect(formatShots(22)).toBe("22 šuta");
    expect(formatShots(101)).toBe("101 šut");
    expect(formatShots(111)).toBe("111 šuteva");
  });
});

describe("datumi", () => {
  it("formatDate", () => {
    expect(formatDate("2026-12-05")).toBe("5. 12. 2026.");
    expect(formatDate("kriv")).toBe("kriv");
  });

  it("todayIso koristi lokalni datum", () => {
    expect(todayIso(new Date(2026, 11, 5))).toBe("2026-12-05");
  });
});
