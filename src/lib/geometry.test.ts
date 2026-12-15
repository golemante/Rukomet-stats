import { describe, it, expect } from "vitest";
import {
  angleFromAxis,
  clampToHalfCourt,
  distanceToGoal,
  metersToView,
  mirrorX,
  viewToMeters,
  zoneOf,
} from "./geometry";

describe("distanceToGoal", () => {
  it("računa udaljenost od sredine gola", () => {
    expect(distanceToGoal({ x: 0, y: 7 })).toBe(7);
    expect(distanceToGoal({ x: 3, y: 4 })).toBe(5);
  });
});

describe("angleFromAxis", () => {
  it("0° ispred gola, 45° dijagonalno, 90° na liniji gola", () => {
    expect(angleFromAxis({ x: 0, y: 5 })).toBeCloseTo(0);
    expect(angleFromAxis({ x: 5, y: 5 })).toBeCloseTo(45);
    expect(angleFromAxis({ x: 5, y: 0 })).toBeCloseTo(90);
    expect(angleFromAxis({ x: -5, y: 0 })).toBeCloseTo(90);
  });
});

describe("zoneOf", () => {
  it("krila", () => {
    expect(zoneOf({ x: -9, y: 3 })).toBe("krilo_l");
    expect(zoneOf({ x: 9, y: 3 })).toBe("krilo_d");
    expect(zoneOf({ x: -10, y: 1 })).toBe("krilo_l");
  });

  it("blizu (6 m)", () => {
    expect(zoneOf({ x: 0, y: 7 })).toBe("blizu");
    expect(zoneOf({ x: 0, y: 7.5 })).toBe("blizu"); // granica je uključena
  });

  it("vanjski šuteri", () => {
    expect(zoneOf({ x: 0, y: 9 })).toBe("vanjski_s");
    expect(zoneOf({ x: 2, y: 9 })).toBe("vanjski_s"); // kut oko 12°
    expect(zoneOf({ x: 0, y: 7.6 })).toBe("vanjski_s");
    expect(zoneOf({ x: -5, y: 8 })).toBe("vanjski_l");
    expect(zoneOf({ x: 5, y: 8 })).toBe("vanjski_d");
  });

  it("daleki šut", () => {
    expect(zoneOf({ x: 0, y: 15 })).toBe("daleki");
    expect(zoneOf({ x: -9, y: 8 })).toBe("daleki"); // d > 11,5
    expect(zoneOf({ x: -10, y: 4 })).toBe("daleki"); // krilo ali predaleko
  });

  it("simetrija: zrcaljenje daje zrcalnu zonu", () => {
    const p = { x: -5, y: 8 };
    expect(zoneOf(p)).toBe("vanjski_l");
    expect(zoneOf(mirrorX(p))).toBe("vanjski_d");
  });
});

describe("mirrorX i clamp", () => {
  it("mirrorX mijenja samo predznak x", () => {
    expect(mirrorX({ x: 3, y: 8 })).toEqual({ x: -3, y: 8 });
  });

  it("clampToHalfCourt drži točku na terenu", () => {
    expect(clampToHalfCourt({ x: 12, y: -1 })).toEqual({ x: 10, y: 0 });
    expect(clampToHalfCourt({ x: -12, y: 25 })).toEqual({ x: -10, y: 20 });
    expect(clampToHalfCourt({ x: 1, y: 2 })).toEqual({ x: 1, y: 2 });
  });
});

describe("pretvorba metri <-> prikaz", () => {
  it("gol je na vrhu, lijevo je negativan x", () => {
    expect(metersToView({ x: 0, y: 0 }, 10)).toEqual({ x: 100, y: 0 });
    expect(metersToView({ x: -10, y: 20 }, 10)).toEqual({ x: 0, y: 200 });
  });

  it("povratna pretvorba vraća istu točku", () => {
    const p = { x: -3.5, y: 8.2 };
    const back = viewToMeters(metersToView(p, 17), 17);
    expect(back.x).toBeCloseTo(p.x);
    expect(back.y).toBeCloseTo(p.y);
  });
});
