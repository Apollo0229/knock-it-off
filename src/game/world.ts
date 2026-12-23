import Matter from "matter-js";
import { BREAK_BONUS, ITEMS, type ItemKind, type ItemSpec } from "./items.ts";

const { Bodies, Body, Composite, Engine, Events } = Matter;

/** The scene is laid out in fixed logical pixels; the canvas scales it to fit. */
export const WIDTH = 960;
export const HEIGHT = 540;
export const DESK = { left: 150, right: 810, top: 360, thickness: 26 } as const;
export const FLOOR_Y = 505;
/** Where the cat's arm starts, and how far it can reach. */
export const SHOULDER = { x: 500, y: 300 } as const;
export const REACH = 360;
export const PAW_RADIUS = 16;
/** The paw stays above the desk top and this far below the top of the screen. */
const PAW_MIN_Y = 70;
const PAW_MAX_Y = DESK.top - PAW_RADIUS - 2;
/** An item whose centre drops this far below the desk top has left the desk. */
const OFF_DESK_DEPTH = 30;
/** Fragile things break when they hit the floor faster than this (px per step). */
const BREAK_SPEED = 5;
const MAX_SHARDS = 160;
const MAX_PAW_SPEED = 30;

const CAT = { static: 0x1, paw: 0x2, item: 0x4, shard: 0x8 } as const;

export interface Placement {
  kind: ItemKind;
  x: number;
  /** Defaults to resting on the desk. */
  y?: number;
}

export interface Item {
  id: number;
  spec: ItemSpec;
  body: Matter.Body;
  knocked: boolean;
  broken: boolean;
}

export interface Shard {
  body: Matter.Body;
  kind: ItemKind;
}

export type GameEvent =
  | { type: "knock"; item: Item; value: number; x: number; y: number }
  | { type: "break"; item: Item; value: number; x: number; y: number };

/** Left to right along the desk. */
export const DEFAULT_LAYOUT: Placement[] = [
  { kind: "plant", x: 190 },
  { kind: "papers", x: 260 },
  { kind: "mug", x: 330 },
  { kind: "duck", x: 385 },
  { kind: "usb", x: 440 },
  { kind: "trophy", x: 560 },
  { kind: "phone", x: 615 },
  { kind: "stapler", x: 680 },
  { kind: "globe", x: 760 },
];

export interface WorldOptions {
  layout?: Placement[];
  /** Random numbers for shard spray; tests pass a seeded one. */
  random?: () => number;
}

/**
 * The game's physics and rules, with no drawing, so it runs the same in a browser and in tests.
 * Call `step()` at a fixed 60 Hz.
 */
export class World {
  readonly engine = Engine.create({ gravity: { x: 0, y: 1.1 } });
  readonly items: Item[] = [];
  readonly shards: Shard[] = [];
  readonly paw: Matter.Body;
  readonly floor: Matter.Body;
  damage = 0;
  knockedCount = 0;
  #target = { x: SHOULDER.x + 100, y: 250 };
  #listeners = new Set<(event: GameEvent) => void>();
  #random: () => number;
  #pendingBreaks: Item[] = [];

  constructor(options: WorldOptions = {}) {
    this.#random = options.random ?? Math.random;
    const solid = { isStatic: true, friction: 0.6, collisionFilter: { category: CAT.static } };
    const deskWidth = DESK.right - DESK.left;
    this.floor = Bodies.rectangle(WIDTH / 2, FLOOR_Y + 40, WIDTH + 400, 80, { ...solid, label: "floor" });
    Composite.add(this.engine.world, [
      Bodies.rectangle(DESK.left + deskWidth / 2, DESK.top + DESK.thickness / 2, deskWidth, DESK.thickness, {
        ...solid,
        label: "desk",
      }),
      this.floor,
      // Off-screen walls so nothing escapes sideways.
      Bodies.rectangle(-40, HEIGHT / 2, 80, HEIGHT * 4, solid),
      Bodies.rectangle(WIDTH + 40, HEIGHT / 2, 80, HEIGHT * 4, solid),
    ]);

    this.paw = Bodies.circle(this.#target.x, this.#target.y, PAW_RADIUS, {
      label: "paw",
      density: 0.05,
      friction: 0.4,
      inertia: Infinity,
      collisionFilter: { category: CAT.paw, mask: CAT.item },
    });
    Composite.add(this.engine.world, this.paw);

    for (const placement of options.layout ?? DEFAULT_LAYOUT) this.#addItem(placement);

    Events.on(this.engine, "collisionStart", (event) => {
      for (const { bodyA, bodyB } of event.pairs) {
        const other = bodyA === this.floor ? bodyB : bodyB === this.floor ? bodyA : null;
        if (!other) continue;
        const item = this.items.find((it) => it.body === other);
        // Collision events fire before the impact is resolved, so this is the landing speed.
        if (item && item.spec.fragile && !item.broken && other.speed > BREAK_SPEED) this.#pendingBreaks.push(item);
      }
    });
  }

  get target(): Readonly<{ x: number; y: number }> {
    return this.#target;
  }

  /** Point the paw somewhere; it is kept within the cat's reach and above the desk. */
  setPawTarget(x: number, y: number): void {
    let dx = x - SHOULDER.x;
    let dy = y - SHOULDER.y;
    const dist = Math.hypot(dx, dy);
    if (dist > REACH) {
      dx = (dx / dist) * REACH;
      dy = (dy / dist) * REACH;
    }
    this.#target = {
      x: SHOULDER.x + dx,
      y: Math.min(PAW_MAX_Y, Math.max(PAW_MIN_Y, SHOULDER.y + dy)),
    };
  }

  /** Moves the paw target by a step, for keyboard play. */
  nudgePaw(dx: number, dy: number): void {
    this.setPawTarget(this.#target.x + dx, this.#target.y + dy);
  }

  onEvent(listener: (event: GameEvent) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  get remaining(): number {
    return this.items.length - this.knockedCount;
  }

  step(): void {
    // The paw chases the target with a capped speed, so a fast swipe hits harder than a slow push.
    const vx = (this.#target.x - this.paw.position.x) * 0.4;
    const vy = (this.#target.y - this.paw.position.y) * 0.4;
    const speed = Math.hypot(vx, vy);
    const scale = speed > MAX_PAW_SPEED ? MAX_PAW_SPEED / speed : 1;
    Body.setVelocity(this.paw, { x: vx * scale, y: vy * scale });

    Engine.update(this.engine, 1000 / 60);

    for (const item of this.items) {
      if (!item.knocked && item.body.position.y > DESK.top + OFF_DESK_DEPTH) {
        item.knocked = true;
        this.knockedCount++;
        this.#emit({ type: "knock", item, value: item.spec.value, ...item.body.position });
      }
    }
    for (const item of this.#pendingBreaks.splice(0)) this.#shatter(item);
  }

  #addItem({ kind, x, y }: Placement): void {
    const spec = ITEMS[kind];
    const options = {
      label: kind,
      density: spec.density,
      friction: 0.5,
      frictionStatic: 0.8,
      restitution: kind === "duck" ? 0.5 : 0.15,
      collisionFilter: { category: CAT.item, mask: CAT.static | CAT.item | CAT.paw },
    };
    const restY = DESK.top - spec.h / 2;
    const body =
      spec.shape === "ball"
        ? Bodies.circle(x, y ?? restY, spec.w / 2, options)
        : Bodies.rectangle(x, y ?? restY, spec.w, spec.h, { ...options, chamfer: { radius: 3 } });
    Composite.add(this.engine.world, body);
    this.items.push({ id: this.items.length, spec, body, knocked: false, broken: false });
  }

  #shatter(item: Item): void {
    item.broken = true;
    const { position, velocity } = item.body;
    Composite.remove(this.engine.world, item.body);
    const pieces = 5 + Math.floor(this.#random() * 3);
    for (let i = 0; i < pieces; i++) {
      const size = 4 + this.#random() * 6;
      const shard = Bodies.polygon(position.x + (this.#random() - 0.5) * 20, position.y - 6, 3, size, {
        friction: 0.8,
        restitution: 0.2,
        density: 0.001,
        collisionFilter: { category: CAT.shard, mask: CAT.static },
      });
      Body.setVelocity(shard, {
        x: velocity.x * 0.4 + (this.#random() - 0.5) * 9,
        y: -3 - this.#random() * 6,
      });
      Body.setAngularVelocity(shard, (this.#random() - 0.5) * 0.6);
      Composite.add(this.engine.world, shard);
      this.shards.push({ body: shard, kind: item.spec.kind });
    }
    // Keep the floor messy, but not unbounded.
    for (const old of this.shards.splice(0, Math.max(0, this.shards.length - MAX_SHARDS))) {
      Composite.remove(this.engine.world, old.body);
    }
    this.#emit({ type: "break", item, value: Math.round(item.spec.value * BREAK_BONUS), ...position });
  }

  #emit(event: GameEvent): void {
    this.damage += event.value;
    for (const listener of this.#listeners) listener(event);
  }
}
