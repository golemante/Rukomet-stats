import { describe, it, expect } from "vitest";
import type { Shot } from "../types";
import {
  ZONE_ORDER,
  efficiency,
  filterShots,
  formatRate,
  goalGridStats,
  onTarget,
  rate,
  savePct,
  statsByGoalkeeper,
  statsByShooter,
  statsByZone,
  tally,
} from "./stats";

let counter = 0;
/** Šut s razumnim zadanim vrijednostima (srednji vanjski, gol). */
function shot(p: Partial<Shot> = {}): Shot {
  counter++;
  return {
    id: `s${counter}`,
    matchId: "m",
    half: 1,
    x: 0,
    y: 9,
    outcome: "gol",
    situation: "jednako",
    createdAt: counter,
    ...p,
  };
}

describe("tally", () => {
  it("broji sve ishode, a šutevi su svi zabilježeni", () => {
    const t = tally([
      shot({ outcome: "gol" }),
      shot({ outcome: "gol" }),
      shot({ outcome: "obrana" }),
      shot({ outcome: "blokada" }),
      shot({ outcome: "pored" }),
      shot({ outcome: "stativa" }),
    ]);
    expect(t).toEqual({
      shots: 6,
      goals: 2,
      saves: 1,
      blocks: 1,
      wides: 1,
      posts: 1,
    });
    expect(onTarget(t)).toBe(3);
  });

  it("prazan popis daje nule", () => {
    expect(tally([]).shots).toBe(0);
  });
});

describe("postoci", () => {
  it("nula u nazivniku daje null, ne NaN", () => {
    expect(rate(0, 0).pct).toBeNull();
    expect(formatRate(rate(0, 0))).toBe("– (n=0)");
  });

  it("formatRate zaokružuje i ispisuje n", () => {
    expect(formatRate(rate(2, 3))).toBe("67 % (n=3)");
    expect(formatRate(rate(1, 2))).toBe("50 % (n=2)");
    expect(formatRate(rate(0, 4))).toBe("0 % (n=4)");
  });

  it("učinkovitost = golovi / svi šutevi", () => {
    const t = tally([
      shot({ outcome: "gol" }),
      shot({ outcome: "gol" }),
      shot({ outcome: "obrana" }),
      shot({ outcome: "blokada" }),
      shot({ outcome: "pored" }),
    ]);
    const e = efficiency(t);
    expect(e.pct).toBeCloseTo(40);
    expect(e.den).toBe(5);
  });

  it("postotak obrana ne uključuje blokade, pored ni stative", () => {
    const t = tally([
      shot({ outcome: "obrana" }),
      shot({ outcome: "obrana" }),
      shot({ outcome: "obrana" }),
      shot({ outcome: "gol" }),
      shot({ outcome: "blokada" }),
      shot({ outcome: "blokada" }),
      shot({ outcome: "pored" }),
      shot({ outcome: "stativa" }),
    ]);
    const r = savePct(t);
    expect(r.pct).toBeCloseTo(75);
    expect(r.den).toBe(4);
  });

  it("samo blokade i promašaji: postotak obrana je null", () => {
    const t = tally([shot({ outcome: "blokada" }), shot({ outcome: "pored" })]);
    expect(savePct(t).pct).toBeNull();
  });
});

describe("filterShots", () => {
  const shots = [
    shot({ half: 1, shooterId: "a", goalkeeperId: "g1" }),
    shot({ half: 2, shooterId: "a", goalkeeperId: "g2" }),
    shot({ half: 2, shooterId: undefined, goalkeeperId: undefined }),
    shot({ half: 2, shooterId: "b", goalkeeperId: "g1", x: -9, y: 3 }),
  ];

  it("bez filtera vraća sve", () => {
    expect(filterShots(shots, {})).toHaveLength(4);
  });

  it("po poluvremenu", () => {
    expect(filterShots(shots, { half: 1 })).toHaveLength(1);
    expect(filterShots(shots, { half: 2 })).toHaveLength(3);
  });

  it("po šuteru; null znači nepoznat", () => {
    expect(filterShots(shots, { shooterId: "a" })).toHaveLength(2);
    expect(filterShots(shots, { shooterId: null })).toHaveLength(1);
  });

  it("po vratara; null znači bez upisanog vratara", () => {
    expect(filterShots(shots, { goalkeeperId: "g1" })).toHaveLength(2);
    expect(filterShots(shots, { goalkeeperId: null })).toHaveLength(1);
  });

  it("po zoni", () => {
    expect(filterShots(shots, { zone: "krilo_l" })).toHaveLength(1);
    expect(filterShots(shots, { zone: "vanjski_s" })).toHaveLength(3);
  });

  it("kombinacija filtera", () => {
    const out = filterShots(shots, { half: 2, goalkeeperId: "g1" });
    expect(out).toHaveLength(1);
    expect(out[0].shooterId).toBe("b");
  });
});

describe("statsByZone", () => {
  it("uvijek vraća sve zone redom, i one bez šuteva", () => {
    const rows = statsByZone([]);
    expect(rows.map((r) => r.zone)).toEqual([...ZONE_ORDER]);
    expect(rows.every((r) => r.tally.shots === 0)).toBe(true);
    expect(rows[0].efficiency.pct).toBeNull();
  });

  it("razvrstava šuteve po zonama i računa postotke", () => {
    const rows = statsByZone([
      shot({ x: -9, y: 3, outcome: "gol" }), // krilo_l
      shot({ x: -9, y: 3, outcome: "obrana" }), // krilo_l
      shot({ x: 0, y: 7, outcome: "pored" }), // blizu
      shot({ x: 0, y: 15, outcome: "gol" }), // daleki
      shot({ x: 5, y: 8, outcome: "obrana" }), // vanjski_d
    ]);
    const by = Object.fromEntries(rows.map((r) => [r.zone, r]));
    expect(by.krilo_l.tally.shots).toBe(2);
    expect(by.krilo_l.efficiency.pct).toBeCloseTo(50);
    expect(by.krilo_l.savePct.pct).toBeCloseTo(50);
    expect(by.blizu.tally.wides).toBe(1);
    expect(by.blizu.savePct.pct).toBeNull();
    expect(by.daleki.tally.goals).toBe(1);
    expect(by.vanjski_d.savePct.pct).toBeCloseTo(100);
    expect(by.krilo_d.tally.shots).toBe(0);
  });
});

describe("statsByShooter", () => {
  const roster = [
    { id: "a", number: 7, name: "Ivo" },
    { id: "b", number: 3 },
    { id: "c", number: 9 }, // nije šutirao
  ];

  it("samo igrači koji su šutirali, poredak po šutevima, nepoznat na kraju", () => {
    const rows = statsByShooter(
      [
        shot({ shooterId: "a", outcome: "gol" }),
        shot({ shooterId: "a", outcome: "obrana" }),
        shot({ shooterId: "a", outcome: "pored" }),
        shot({ shooterId: "b", outcome: "gol" }),
        shot({ shooterId: undefined, outcome: "gol" }),
        shot({ shooterId: undefined, outcome: "gol" }),
      ],
      roster,
    );
    expect(rows.map((r) => r.shooterId)).toEqual(["a", "b", null]);
    expect(rows[0].player?.name).toBe("Ivo");
    expect(rows[0].efficiency.pct).toBeCloseTo(100 / 3);
    expect(rows[0].efficiency.den).toBe(3);
    expect(rows[2].player).toBeUndefined();
    expect(rows[2].tally.shots).toBe(2);
  });

  it("isti broj šuteva: manji broj dresa prvi", () => {
    const rows = statsByShooter(
      [shot({ shooterId: "a" }), shot({ shooterId: "b" })],
      roster,
    );
    expect(rows.map((r) => r.shooterId)).toEqual(["b", "a"]);
  });
});

describe("statsByGoalkeeper", () => {
  const keepers = [
    { id: "g2", number: 12 },
    { id: "g1", number: 1, name: "Prvi" },
  ];

  it("svi vratari po broju dresa, i oni bez šuteva", () => {
    const rows = statsByGoalkeeper(
      [
        shot({ goalkeeperId: "g1", outcome: "obrana" }),
        shot({ goalkeeperId: "g1", outcome: "obrana" }),
        shot({ goalkeeperId: "g1", outcome: "gol" }),
        shot({ goalkeeperId: "g1", outcome: "blokada" }),
      ],
      keepers,
    );
    expect(rows.map((r) => r.goalkeeperId)).toEqual(["g1", "g2"]);
    expect(rows[0].tally.shots).toBe(4);
    expect(rows[0].savePct.pct).toBeCloseTo(200 / 3);
    expect(rows[0].savePct.den).toBe(3);
    expect(rows[1].tally.shots).toBe(0);
    expect(rows[1].savePct.pct).toBeNull();
  });

  it("šutevi bez vratara dobivaju vlastiti red, samo ako ih ima", () => {
    const withOrphan = statsByGoalkeeper(
      [shot({ goalkeeperId: undefined, outcome: "gol" })],
      keepers,
    );
    expect(withOrphan.at(-1)?.goalkeeperId).toBeNull();
    expect(withOrphan.at(-1)?.tally.goals).toBe(1);

    const without = statsByGoalkeeper([shot({ goalkeeperId: "g1" })], keepers);
    expect(without.some((r) => r.goalkeeperId === null)).toBe(false);
  });
});

describe("goalGridStats", () => {
  it("razvrstava golove, obrane i stative po poljima", () => {
    const grid = goalGridStats([
      shot({ outcome: "gol", goalCol: 2, goalRow: 0 }),
      shot({ outcome: "obrana", goalCol: 2, goalRow: 0 }),
      shot({ outcome: "obrana", goalCol: 2, goalRow: 0 }),
      shot({ outcome: "stativa", goalCol: 1, goalRow: 1 }),
      shot({ outcome: "gol", goalCol: 0, goalRow: 2 }),
    ]);
    expect(grid.placed).toBe(5);
    expect(grid.missing).toBe(0);
    const topRight = grid.cells[0][2];
    expect(topRight.goals).toBe(1);
    expect(topRight.saves).toBe(2);
    expect(topRight.savePct.pct).toBeCloseTo(200 / 3);
    expect(topRight.savePct.den).toBe(3);
    expect(grid.cells[1][1].posts).toBe(1);
    expect(grid.cells[1][1].savePct.pct).toBeNull();
    expect(grid.cells[2][0].goals).toBe(1);
    expect(grid.cells[0][0].goals).toBe(0);
  });

  it("blokade i pored se ignoriraju; gol bez mjesta se broji kao missing", () => {
    const grid = goalGridStats([
      shot({ outcome: "blokada", goalCol: 0, goalRow: 0 }),
      shot({ outcome: "pored" }),
      shot({ outcome: "gol" }), // bez goalCol i goalRow
    ]);
    expect(grid.placed).toBe(0);
    expect(grid.missing).toBe(1);
    expect(
      grid.cells.flat().every((c) => c.goals + c.saves + c.posts === 0),
    ).toBe(true);
  });

  it("mreža je uvijek 3 x 3", () => {
    const grid = goalGridStats([]);
    expect(grid.cells).toHaveLength(3);
    expect(grid.cells.every((r) => r.length === 3)).toBe(true);
  });
});
