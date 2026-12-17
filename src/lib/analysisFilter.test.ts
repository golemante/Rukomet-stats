import { describe, it, expect } from "vitest";
import {
  ALL,
  NO_SELECTION,
  UNKNOWN,
  hasFilter,
  toShotFilter,
} from "./analysisFilter";

describe("toShotFilter", () => {
  it("bez odabira nema nijednog filtera", () => {
    expect(toShotFilter(NO_SELECTION)).toEqual({
      half: undefined,
      shooterId: undefined,
      goalkeeperId: undefined,
      zone: undefined,
    });
  });

  it("poluvrijeme se pretvara u broj", () => {
    expect(toShotFilter({ ...NO_SELECTION, half: "1" }).half).toBe(1);
    expect(toShotFilter({ ...NO_SELECTION, half: "2" }).half).toBe(2);
  });

  it("'?' znači nepoznat šuter, odnosno šutevi bez vratara (null)", () => {
    const f = toShotFilter({
      ...NO_SELECTION,
      shooter: UNKNOWN,
      keeper: UNKNOWN,
    });
    expect(f.shooterId).toBeNull();
    expect(f.goalkeeperId).toBeNull();
  });

  it("id igrača i zona prolaze nepromijenjeni", () => {
    const f = toShotFilter({
      half: ALL,
      shooter: "abc",
      keeper: "g1",
      zone: "krilo_l",
    });
    expect(f.shooterId).toBe("abc");
    expect(f.goalkeeperId).toBe("g1");
    expect(f.zone).toBe("krilo_l");
  });
});

describe("hasFilter", () => {
  it("prepoznaje aktivan filter", () => {
    expect(hasFilter(NO_SELECTION)).toBe(false);
    expect(hasFilter({ ...NO_SELECTION, zone: "blizu" })).toBe(true);
    expect(hasFilter({ ...NO_SELECTION, shooter: UNKNOWN })).toBe(true);
  });
});
