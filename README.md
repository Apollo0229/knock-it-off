# Knock It Off

**You are a cat. The desk is full of things. You know what to do.**

A small physics game for the browser. Swipe your paw across a cluttered office desk and send the boss's coffee, a plant named Gary and the only USB stick that works crashing to the floor. Every item has a price; fragile things smash for a bonus. The human's mood tracks the bill.

**▶ Play it: https://apollo0229.github.io/knock-it-off/**

![A cat swiping things off a desk, with "-$45 A plant named Gary" and "SMASH!" floating above](docs/screenshot.png)

## How to play

- **Mouse or finger:** move to swing the paw. Fast swipes hit harder.
- **Keyboard:** focus the game and hold the arrow keys.
- **Tidy the desk** puts everything back for another go.

## How it's made

- **React 19 + TypeScript** for the page, **Matter.js** for the physics, and a hand-drawn **Canvas 2D** renderer (no images: the cat, desk and items are all drawn in code).
- The game rules live in [`src/game/world.ts`](src/game/world.ts) with no drawing code, so they run the same in the browser and in **Vitest**. Tests cover knocking things off, smashing, scoring once per item and keeping the paw in reach.
- A fixed 60 Hz physics step with a frame-time accumulator keeps the game the same speed on any screen.
- Score updates are announced to screen readers, and the game can be played with the keyboard.
- GitHub Actions type-checks, tests and builds every change, then publishes `main` to GitHub Pages.

## Run it locally

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # game rules
npm run typecheck
npm run build
```

## Roadmap

1. ✅ **A desk to wreck:** physics, a paw that follows you, smashing, damage counter. Live on GitHub Pages.
2. **The human:** they keep glancing back. Freeze in time or get caught. Sixty-second rounds.
3. **Polish:** sounds, slow-motion smashes, an end screen with a ridiculous title.
4. **More desks:** kitchen, birthday party; combos; best scores saved in the browser; phone layout.
5. **Launch:** browser tests, a GIF, link previews.

## License

[MIT](LICENSE)
