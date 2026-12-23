import type Matter from "matter-js";
import type { ItemKind } from "./items.ts";
import { DESK, FLOOR_Y, HEIGHT, PAW_RADIUS, SHOULDER, WIDTH, type Item, type World } from "./world.ts";

const COLORS = {
  wall: "#fdf1d6",
  wallStripe: "#f8e6bf",
  floor: "#b7793f",
  floorDark: "#9a6331",
  deskTop: "#8a4b22",
  deskFront: "#6e3a19",
  deskEdge: "#a35f30",
  fur: "#f29b38",
  furDark: "#c96f17",
  furLight: "#ffd9a3",
  outline: "#3b2414",
  bean: "#f7a8b8",
} as const;

const SHARD_COLORS: Record<ItemKind, string> = {
  mug: "#f8fafc",
  plant: "#c8643b",
  stapler: "#dc2626",
  duck: "#facc15",
  phone: "#1f2937",
  globe: "#bfdbfe",
  trophy: "#eab308",
  papers: "#ffffff",
  usb: "#64748b",
};

interface Popup {
  text: string;
  x: number;
  y: number;
  age: number;
  color: string;
  size: number;
}

/** Short-lived visual flourishes that are not part of the physics. */
export class Effects {
  popups: Popup[] = [];
  shake = 0;

  popup(text: string, x: number, y: number, color = "#b91c1c", size = 22): void {
    this.popups.push({ text, x: Math.min(WIDTH - 90, Math.max(90, x)), y, age: 0, color, size });
  }

  update(dt: number): void {
    for (const p of this.popups) p.age += dt;
    this.popups = this.popups.filter((p) => p.age < 1.6);
    this.shake = Math.max(0, this.shake - dt * 3);
  }
}

export function drawScene(ctx: CanvasRenderingContext2D, world: World, fx: Effects, time: number): void {
  ctx.save();
  if (fx.shake > 0) {
    const s = fx.shake * 8;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawRoom(ctx, time);
  drawCatBody(ctx, world, time);
  drawDesk(ctx);
  for (const item of world.items) if (!item.broken) drawItem(ctx, item, time);
  for (const shard of world.shards) drawShard(ctx, shard.body, SHARD_COLORS[shard.kind]);
  drawArm(ctx, world.paw.position);
  ctx.restore();
  drawPopups(ctx, fx);
}

function drawRoom(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = COLORS.wallStripe;
  for (let x = 0; x < WIDTH; x += 48) ctx.fillRect(x, 0, 20, FLOOR_Y);

  // Window with a sky and a drifting cloud.
  roundRect(ctx, 60, 60, 170, 130, 8, "#7dd3fc", COLORS.outline, 4);
  const cloudX = 70 + ((time * 8) % 190);
  ctx.save();
  ctx.beginPath();
  ctx.rect(62, 62, 166, 126);
  ctx.clip();
  ctx.fillStyle = "#fff";
  for (const [dx, dy, r] of [[0, 0, 16], [18, -6, 18], [36, 0, 14]] as const) {
    ctx.beginPath();
    ctx.arc(cloudX + dx, 110 + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(145, 60);
  ctx.lineTo(145, 190);
  ctx.moveTo(60, 125);
  ctx.lineTo(230, 125);
  ctx.stroke();

  // A motivational poster, slightly crooked.
  ctx.save();
  ctx.translate(760, 70);
  ctx.rotate(0.04);
  roundRect(ctx, -70, -10, 140, 110, 4, "#1e3a8a", COLORS.outline, 3);
  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HANG IN", 0, 70);
  ctx.fillText("THERE", 0, 88);
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 22);
  ctx.stroke();
  ctx.fillStyle = COLORS.fur;
  ctx.beginPath();
  ctx.arc(0, 34, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Wall clock that is always wrong.
  ctx.save();
  ctx.translate(400, 90);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const [angle, len] of [[time * 0.5, 22], [time * 0.04, 14]] as const) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(angle) * len, -Math.cos(angle) * len);
    ctx.stroke();
  }
  ctx.restore();

  // Floor boards.
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, FLOOR_Y, WIDTH, HEIGHT - FLOOR_Y);
  ctx.strokeStyle = COLORS.floorDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(WIDTH, FLOOR_Y);
  for (let x = 40; x < WIDTH; x += 120) {
    ctx.moveTo(x, FLOOR_Y + 12);
    ctx.lineTo(x + 60, FLOOR_Y + 12);
  }
  ctx.stroke();
}

function drawDesk(ctx: CanvasRenderingContext2D): void {
  const w = DESK.right - DESK.left;
  ctx.fillStyle = COLORS.deskFront;
  ctx.fillRect(DESK.left + 30, DESK.top + DESK.thickness, 26, FLOOR_Y - DESK.top - DESK.thickness);
  ctx.fillRect(DESK.right - 56, DESK.top + DESK.thickness, 26, FLOOR_Y - DESK.top - DESK.thickness);
  roundRect(ctx, DESK.left, DESK.top, w, DESK.thickness, 5, COLORS.deskTop, COLORS.outline, 3);
  ctx.fillStyle = COLORS.deskEdge;
  ctx.fillRect(DESK.left + 4, DESK.top + 4, w - 8, 4);
  // A drawer.
  roundRect(ctx, DESK.left + w / 2 - 90, DESK.top + DESK.thickness, 180, 48, 4, COLORS.deskTop, COLORS.outline, 3);
  roundRect(ctx, DESK.left + w / 2 - 20, DESK.top + DESK.thickness + 20, 40, 8, 4, "#e5c07b", COLORS.outline, 2);
}

function drawCatBody(ctx: CanvasRenderingContext2D, world: World, time: number): void {
  const cx = SHOULDER.x - 40;
  const paw = world.paw.position;
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.outline;

  // Tail, swishing.
  const swish = Math.sin(time * 2.2) * 30;
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 50, DESK.top - 10);
  ctx.quadraticCurveTo(cx - 120, DESK.top - 40, cx - 110 + swish, DESK.top - 120);
  ctx.stroke();
  ctx.strokeStyle = COLORS.fur;
  ctx.lineWidth = 15;
  ctx.stroke();

  // Body.
  ctx.fillStyle = COLORS.fur;
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, DESK.top - 30, 70, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.furLight;
  ctx.beginPath();
  ctx.ellipse(cx + 10, DESK.top - 22, 34, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  const hx = cx + 10;
  const hy = DESK.top - 118;
  ctx.fillStyle = COLORS.fur;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx + side * 40, hy - 18);
    ctx.lineTo(hx + side * 34, hy - 62);
    ctx.lineTo(hx + side * 8, hy - 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(hx, hy, 52, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Stripes.
  ctx.strokeStyle = COLORS.furDark;
  ctx.lineWidth = 5;
  for (const dx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(hx + dx, hy - 43);
    ctx.lineTo(hx + dx * 0.8, hy - 30);
    ctx.stroke();
  }

  // Eyes follow the paw; a slow blink every few seconds.
  const look = Math.atan2(paw.y - hy, paw.x - hx);
  const blink = time % 4 < 0.12;
  for (const side of [-1, 1]) {
    const ex = hx + side * 20;
    const ey = hy - 4;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 3;
    if (blink) {
      ctx.beginPath();
      ctx.moveTo(ex - 10, ey);
      ctx.lineTo(ex + 10, ey);
      ctx.stroke();
      continue;
    }
    ctx.beginPath();
    ctx.ellipse(ex, ey, 12, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1f2937";
    ctx.beginPath();
    ctx.ellipse(ex + Math.cos(look) * 4, ey + Math.sin(look) * 4, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(ex + Math.cos(look) * 4 - 2, ey + Math.sin(look) * 4 - 3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Nose, smug mouth, whiskers.
  ctx.fillStyle = COLORS.bean;
  ctx.beginPath();
  ctx.moveTo(hx - 6, hy + 12);
  ctx.lineTo(hx + 6, hy + 12);
  ctx.lineTo(hx, hy + 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(hx, hy + 18);
  ctx.quadraticCurveTo(hx - 6, hy + 27, hx - 13, hy + 22);
  ctx.moveTo(hx, hy + 18);
  ctx.quadraticCurveTo(hx + 6, hy + 27, hx + 13, hy + 22);
  for (const side of [-1, 1]) {
    for (const dy of [-3, 5]) {
      ctx.moveTo(hx + side * 26, hy + 16 + dy / 2);
      ctx.lineTo(hx + side * 62, hy + 12 + dy);
    }
  }
  ctx.stroke();
}

function drawArm(ctx: CanvasRenderingContext2D, paw: Matter.Vector): void {
  ctx.lineCap = "round";
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(SHOULDER.x, SHOULDER.y);
  ctx.lineTo(paw.x, paw.y);
  ctx.stroke();
  ctx.strokeStyle = COLORS.fur;
  ctx.lineWidth = 19;
  ctx.stroke();

  ctx.fillStyle = COLORS.furLight;
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(paw.x, paw.y, PAW_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.bean;
  ctx.beginPath();
  ctx.ellipse(paw.x, paw.y + 3, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy] of [[-8, -6], [0, -9], [8, -6]] as const) {
    ctx.beginPath();
    ctx.arc(paw.x + dx, paw.y + dy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawItem(ctx: CanvasRenderingContext2D, item: Item, time: number): void {
  const { position, angle } = item.body;
  const { w, h } = item.spec;
  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.rotate(angle);
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.outline;
  const o = COLORS.outline;
  switch (item.spec.kind) {
    case "mug": {
      ctx.beginPath();
      ctx.arc(w / 2, 0, 9, -Math.PI / 2, Math.PI / 2);
      ctx.lineWidth = 5;
      ctx.stroke();
      roundRect(ctx, -w / 2, -h / 2, w, h, 5, "#f8fafc", o, 3);
      ctx.fillStyle = "#7c4a24";
      ctx.fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, 5);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BOSS", 0, 6);
      if (!item.knocked) drawSteam(ctx, -h / 2, time);
      break;
    }
    case "plant": {
      ctx.fillStyle = "#16a34a";
      for (const [dx, rot] of [[-10, -0.5], [0, 0], [10, 0.5]] as const) {
        ctx.save();
        ctx.translate(dx * 0.6, -h / 2 + 18);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, -8, 8, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#c8643b";
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2 + 24);
      ctx.lineTo(w / 2, -h / 2 + 24);
      ctx.lineTo(w / 2 - 6, h / 2);
      ctx.lineTo(-w / 2 + 6, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gary has a face.
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(-7, 6, 2.5, 0, Math.PI * 2);
      ctx.arc(7, 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.arc(0, 12, 5, item.knocked ? Math.PI * 1.15 : 0.2, item.knocked ? Math.PI * 1.85 : Math.PI - 0.2);
      ctx.stroke();
      break;
    }
    case "stapler":
      roundRect(ctx, -w / 2, -h / 2 + 8, w, h - 8, 4, "#4b5563", o, 3);
      roundRect(ctx, -w / 2, -h / 2, w - 4, 12, 5, "#dc2626", o, 3);
      break;
    case "duck": {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(w / 2 - 4, -2);
      ctx.lineTo(w / 2 + 8, 2);
      ctx.lineTo(w / 2 - 4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(5, -5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "phone": {
      roundRect(ctx, -w / 2, -h / 2, w, h, 5, "#1f2937", o, 3);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-w / 2 + 4, -h / 2 + 6, w - 8, h - 14);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-6, -h / 2 + 10, 3, 6);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-7, -h / 2 + 9, 14, 8);
      break;
    }
    case "globe": {
      ctx.fillStyle = "#bfdbfe";
      ctx.beginPath();
      ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // A tiny tower inside.
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 12);
      ctx.lineTo(0, -12);
      ctx.lineTo(7, 12);
      ctx.moveTo(-4, 2);
      ctx.lineTo(4, 2);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + time * 0.6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 12, Math.sin(a * 1.3) * 12, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "trophy": {
      roundRect(ctx, -w / 2, h / 2 - 10, w, 10, 2, "#78350f", o, 3);
      ctx.fillStyle = "#eab308";
      ctx.fillRect(-4, -2, 8, h / 2 - 8);
      ctx.strokeRect(-4, -2, 8, h / 2 - 8);
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2, -h / 2);
      ctx.quadraticCurveTo(w / 2, 4, 0, 4);
      ctx.quadraticCurveTo(-w / 2, 4, -w / 2, -h / 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#78350f";
      ctx.font = "bold 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("#1-ish", 0, -h / 2 + 14);
      break;
    }
    case "papers": {
      for (let i = 2; i >= 0; i--) {
        roundRect(ctx, -w / 2 + i * 2, -h / 2 + i * 3, w - i * 2, h - i * 3, 2, i ? "#e5e7eb" : "#fff", o, 2);
      }
      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TAXES · URGENT", 0, 4);
      break;
    }
    case "usb": {
      roundRect(ctx, w / 2 - 9, -h / 2 + 2, 9, h - 4, 1, "#d1d5db", o, 2);
      roundRect(ctx, -w / 2, -h / 2, w - 8, h, 3, "#2563eb", o, 2.5);
      break;
    }
  }
  ctx.restore();
}

function drawSteam(ctx: CanvasRenderingContext2D, top: number, time: number): void {
  ctx.strokeStyle = "rgba(100,116,139,0.55)";
  ctx.lineWidth = 2;
  for (const dx of [-6, 6]) {
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const y = top - 4 - i * 2;
      const x = dx + Math.sin(time * 3 + i * 0.6 + dx) * 3;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawShard(ctx: CanvasRenderingContext2D, body: Matter.Body, color: string): void {
  const [first, ...rest] = body.vertices;
  if (!first) return;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (const v of rest) ctx.lineTo(v.x, v.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawPopups(ctx: CanvasRenderingContext2D, fx: Effects): void {
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  for (const p of fx.popups) {
    const t = p.age / 1.6;
    const pop = Math.min(1, p.age * 8);
    ctx.globalAlpha = 1 - t * t;
    ctx.font = `800 ${Math.round(p.size * (0.6 + 0.4 * pop))}px system-ui, sans-serif`;
    const y = p.y - 40 - p.age * 50;
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#fff";
    ctx.strokeText(p.text, p.x, y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, y);
  }
  ctx.globalAlpha = 1;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke: string,
  lineWidth: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}
