import { useEffect, useRef, useState } from "react";
import { drawScene, Effects } from "./game/render.ts";
import { HEIGHT, WIDTH, World, type GameEvent } from "./game/world.ts";

const STEP = 1 / 60;
/** How far the paw moves per physics step while an arrow key is held. */
const KEY_SPEED = 7;
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export interface Score {
  damage: number;
  knocked: number;
  total: number;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const formatMoney = (n: number): string => money.format(n);

/** The canvas and its game loop. Remount it (with a new `key`) for a fresh desk. */
export function Game({ onScore, onAnnounce }: {
  onScore: (score: Score) => void;
  onAnnounce: (message: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [focused, setFocused] = useState(false);
  // Keep the latest callbacks without restarting the loop.
  const callbacks = useRef({ onScore, onAnnounce });
  callbacks.current = { onScore, onAnnounce };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const world = new World();
    const fx = new Effects();
    const held = new Set<string>();
    const report = () =>
      callbacks.current.onScore({ damage: world.damage, knocked: world.knockedCount, total: world.items.length });
    report();

    const off = world.onEvent((event: GameEvent) => {
      if (event.type === "knock") {
        fx.popup(`-${formatMoney(event.value)}`, event.x, event.y, "#b91c1c", 28);
        fx.popup(event.item.spec.name, event.x, event.y + 26, "#3b2414", 16);
        callbacks.current.onAnnounce(`${event.item.spec.name} knocked off. ${formatMoney(event.value)} of damage.`);
      } else {
        fx.popup("SMASH!", event.x, event.y - 30, "#ea580c", 34);
        fx.shake = 1;
        callbacks.current.onAnnounce(`It smashed. Another ${formatMoney(event.value)}.`);
      }
      report();
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width } = canvas.getBoundingClientRect();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round((width * HEIGHT * dpr) / WIDTH);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const toWorld = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      world.setPawTarget(((e.clientX - rect.left) / rect.width) * WIDTH, ((e.clientY - rect.top) / rect.height) * HEIGHT);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!KEYS[e.key]) return;
      e.preventDefault();
      held.add(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.key);
    const onBlur = () => held.clear();
    canvas.addEventListener("pointermove", toWorld);
    canvas.addEventListener("pointerdown", toWorld);
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("blur", onBlur);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let time = 0;
    const frame = (now: number) => {
      // Cap catch-up after a background tab so the physics never takes a giant leap.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      time += dt;
      while (acc >= STEP) {
        for (const key of held) {
          const [dx, dy] = KEYS[key]!;
          world.nudgePaw(dx * KEY_SPEED, dy * KEY_SPEED);
        }
        world.step();
        acc -= STEP;
      }
      fx.update(dt);
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
      drawScene(ctx, world, fx, time);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      off();
      observer.disconnect();
      canvas.removeEventListener("pointermove", toWorld);
      canvas.removeEventListener("pointerdown", toWorld);
      canvas.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label="A cat behind a cluttered desk. Move the mouse, or use the arrow keys, to swipe things off the desk."
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="block aspect-video w-full cursor-none touch-none rounded-2xl border-4 border-amber-950 bg-amber-50 shadow-[0_8px_0_#451a03] outline-none focus-visible:ring-4 focus-visible:ring-sky-500"
      />
      {focused && (
        <p className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-950/85 px-3 py-1 text-sm font-semibold text-amber-50">
          Arrow keys move the paw
        </p>
      )}
    </div>
  );
}
