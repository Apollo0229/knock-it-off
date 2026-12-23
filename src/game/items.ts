/** Everything a cat might find on a desk, and what it costs the human when it hits the floor. */

export type ItemKind =
  | "mug"
  | "plant"
  | "stapler"
  | "duck"
  | "phone"
  | "globe"
  | "trophy"
  | "papers"
  | "usb";

export interface ItemSpec {
  kind: ItemKind;
  /** Shown when the item is knocked off. */
  name: string;
  /** Damage in dollars when it leaves the desk. */
  value: number;
  shape: "box" | "ball";
  /** Width and height for boxes; for balls, `w` is the diameter. */
  w: number;
  h: number;
  /** Fragile things shatter if they land hard. */
  fragile: boolean;
  density: number;
}

export const ITEMS: Record<ItemKind, ItemSpec> = {
  mug: { kind: "mug", name: "Boss's coffee", value: 18, shape: "box", w: 34, h: 40, fragile: true, density: 0.002 },
  plant: { kind: "plant", name: "A plant named Gary", value: 45, shape: "box", w: 44, h: 62, fragile: true, density: 0.002 },
  stapler: { kind: "stapler", name: "The red stapler", value: 25, shape: "box", w: 62, h: 22, fragile: false, density: 0.004 },
  duck: { kind: "duck", name: "Debugging duck", value: 8, shape: "ball", w: 34, h: 34, fragile: false, density: 0.0008 },
  phone: { kind: "phone", name: "Phone on 2% battery", value: 899, shape: "box", w: 26, h: 48, fragile: true, density: 0.003 },
  globe: { kind: "globe", name: "Snow globe from Paris", value: 60, shape: "ball", w: 42, h: 42, fragile: true, density: 0.003 },
  trophy: { kind: "trophy", name: "“World's okayest employee” trophy", value: 30, shape: "box", w: 32, h: 54, fragile: false, density: 0.003 },
  papers: { kind: "papers", name: "Tax documents", value: 1200, shape: "box", w: 74, h: 16, fragile: false, density: 0.001 },
  usb: { kind: "usb", name: "The only USB stick that works", value: 300, shape: "box", w: 28, h: 12, fragile: false, density: 0.002 },
};

/** Smashing a fragile item adds this share of its value on top. */
export const BREAK_BONUS = 0.5;
