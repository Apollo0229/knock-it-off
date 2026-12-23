import { useState } from "react";
import { formatMoney, Game, type Score } from "./Game.tsx";

/** How the human will feel when they get back, by total damage. */
export function moodFor(damage: number): string {
  if (damage === 0) return "Blissfully unaware";
  if (damage < 100) return "Mildly suspicious";
  if (damage < 1000) return "Sighing loudly";
  if (damage < 2500) return "Calling the landlord";
  return "Updating their résumé";
}

export function App() {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState<Score>({ damage: 0, knocked: 0, total: 0 });
  const [announcement, setAnnouncement] = useState("");
  const cleared = score.total > 0 && score.knocked === score.total;

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-4 px-4 py-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-black tracking-tight text-amber-950 sm:text-5xl">Knock It Off</h1>
          <p className="mt-1 text-lg text-amber-900">You are a cat. The desk is full of things. You know what to do.</p>
        </div>
        <button
          type="button"
          onClick={() => setRound((r) => r + 1)}
          className="rounded-xl border-4 border-amber-950 bg-amber-300 px-4 py-2 font-bold text-amber-950 shadow-[0_4px_0_#451a03] transition hover:bg-amber-200 active:translate-y-1 active:shadow-none focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Tidy the desk
        </button>
      </header>

      <section aria-label="Score" className="grid grid-cols-3 gap-3 text-center">
        <Stat label="Damage" value={formatMoney(score.damage)} big />
        <Stat label="Knocked off" value={`${score.knocked} / ${score.total}`} />
        <Stat label="Human's mood" value={moodFor(score.damage)} />
      </section>

      <Game key={round} onScore={setScore} onAnnounce={setAnnouncement} />

      <p className="min-h-7 text-center text-lg font-semibold text-amber-950">
        {cleared ? "Desk cleared. Purrfect. The human will be thrilled." : ""}
      </p>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <footer className="mt-auto text-center text-sm text-amber-900">
        Move your mouse (or finger) to swipe. Arrow keys work too. Made by{" "}
        <a className="font-semibold underline" href="https://github.com/Apollo0229/knock-it-off">
          Apollo0229
        </a>
        .
      </footer>
    </main>
  );
}

function Stat({ label, value, big = false }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="rounded-xl border-4 border-amber-950 bg-white/80 px-2 py-2 shadow-[0_4px_0_#451a03]">
      <p className="text-xs font-bold tracking-wide text-amber-800 uppercase">{label}</p>
      <p className={`font-black ${big ? "text-2xl text-red-700 sm:text-3xl" : "text-base text-amber-950 sm:text-xl"}`}>
        {value}
      </p>
    </div>
  );
}
