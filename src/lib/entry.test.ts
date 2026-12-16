import { describe, it, expect } from "vitest";
import {
  draftToFields,
  inferShotType,
  isDraftComplete,
  needsGoalCell,
} from "./entry";

describe("needsGoalCell", () => {
  it("gol, obrana i stativa traže mjesto u golu", () => {
    expect(needsGoalCell("gol")).toBe(true);
    expect(needsGoalCell("obrana")).toBe(true);
    expect(needsGoalCell("stativa")).toBe(true);
    expect(needsGoalCell("blokada")).toBe(false);
    expect(needsGoalCell("pored")).toBe(false);
  });
});

describe("inferShotType", () => {
  it("izvodi vrstu šuta iz položaja", () => {
    expect(inferShotType({ x: -9, y: 3 })).toBe("krilo");
    expect(inferShotType({ x: 0, y: 7 })).toBe("pivot");
    expect(inferShotType({ x: 0, y: 9 })).toBe("vanjski");
    expect(inferShotType({ x: 0, y: 15 })).toBe("vanjski");
  });
});

describe("isDraftComplete", () => {
  it("traži šutera (ili nepoznatog) i ishod", () => {
    expect(isDraftComplete({ shooterId: undefined, outcome: "pored" })).toBe(
      false,
    );
    expect(isDraftComplete({ shooterId: "a" })).toBe(false);
    expect(isDraftComplete({ shooterId: null, outcome: "pored" })).toBe(true);
    expect(isDraftComplete({ shooterId: "a", outcome: "blokada" })).toBe(true);
  });

  it("za gol traži i mjesto u golu", () => {
    expect(isDraftComplete({ shooterId: "a", outcome: "gol" })).toBe(false);
    expect(
      isDraftComplete({
        shooterId: "a",
        outcome: "gol",
        goalCell: { col: 0, row: 2 },
      }),
    ).toBe(true);
  });
});

describe("draftToFields", () => {
  const p = { x: 1, y: 9 };

  it("sprema mjesto u golu samo kad ga ishod traži", () => {
    const gol = draftToFields(
      p,
      { shooterId: "a", outcome: "gol", goalCell: { col: 2, row: 0 } },
      false,
    );
    expect(gol.goalCol).toBe(2);
    expect(gol.goalRow).toBe(0);
    const pored = draftToFields(
      p,
      { shooterId: "a", outcome: "pored", goalCell: { col: 2, row: 0 } },
      false,
    );
    expect(pored.goalCol).toBe(undefined);
    expect(pored.goalRow).toBe(undefined);
  });

  it("nepoznat šuter postaje prazno polje", () => {
    expect(
      draftToFields(p, { shooterId: null, outcome: "blokada" }, false)
        .shooterId,
    ).toBe(undefined);
  });

  it("sedmerac postavlja vrstu šuta", () => {
    expect(
      draftToFields({ x: 0, y: 7 }, { shooterId: "a", outcome: "pored" }, true)
        .shotType,
    ).toBe("sedmerac");
    expect(
      draftToFields(p, { shooterId: "a", outcome: "pored" }, false).shotType,
    ).toBe("vanjski");
  });
});
