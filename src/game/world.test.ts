import { describe, expect, it } from "vitest";
import { BREAK_BONUS, ITEMS } from "./items.ts";
import { DESK, PAW_RADIUS, REACH, SHOULDER, World, type GameEvent } from "./world.ts";

/** A small deterministic random source, so shard sprays are repeatable. */
function seeded(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function run(world: World, steps: number): void {
  for (let i = 0; i < steps; i++) world.step();
}

function record(world: World): GameEvent[] {
  const events: GameEvent[] = [];
  world.onEvent((e) => events.push(e));
  return events;
}

describe("World", () => {
  it("leaves the desk alone when the cat does nothing", () => {
    const world = new World({ random: seeded() });
    const events = record(world);
    run(world, 300);
    expect(events).toEqual([]);
    expect(world.damage).toBe(0);
    for (const item of world.items) expect(item.body.position.y).toBeLessThan(DESK.top);
  });

  it("scores an item once when it falls off the desk", () => {
    const world = new World({ layout: [{ kind: "stapler", x: 900, y: 200 }], random: seeded() });
    const events = record(world);
    run(world, 240);
    expect(events.map((e) => e.type)).toEqual(["knock"]);
    expect(world.damage).toBe(ITEMS.stapler.value);
    expect(world.knockedCount).toBe(1);
    expect(world.remaining).toBe(0);
  });

  it("shatters fragile things that land hard, for a bonus", () => {
    const world = new World({ layout: [{ kind: "mug", x: 880, y: 80 }], random: seeded() });
    const events = record(world);
    run(world, 240);
    expect(events.map((e) => e.type)).toEqual(["knock", "break"]);
    expect(world.items[0]!.broken).toBe(true);
    expect(world.shards.length).toBeGreaterThanOrEqual(5);
    expect(world.damage).toBe(ITEMS.mug.value + Math.round(ITEMS.mug.value * BREAK_BONUS));
  });

  it("does not break sturdy things", () => {
    const world = new World({ layout: [{ kind: "trophy", x: 880, y: 80 }], random: seeded() });
    run(world, 240);
    expect(world.items[0]!.broken).toBe(false);
    expect(world.shards).toEqual([]);
  });

  it("swiping along the desk knocks things off", () => {
    const world = new World({ random: seeded() });
    const events = record(world);
    const y = DESK.top - 24;
    world.setPawTarget(200, y);
    run(world, 40);
    for (let x = 200; x <= 860; x += 6) {
      world.setPawTarget(x, y);
      world.step();
    }
    run(world, 240);
    expect(world.knockedCount).toBeGreaterThanOrEqual(3);
    expect(world.damage).toBe(events.reduce((sum, e) => sum + e.value, 0));
  });

  it("keeps the paw within reach and above the desk", () => {
    const world = new World();
    world.setPawTarget(-500, 2000);
    const { x, y } = world.target;
    expect(Math.hypot(x - SHOULDER.x, y - SHOULDER.y)).toBeLessThanOrEqual(REACH + 0.001);
    expect(y).toBeLessThanOrEqual(DESK.top - PAW_RADIUS);
  });
});
