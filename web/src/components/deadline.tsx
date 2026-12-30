"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clock, countdown, timeLeft } from "@/lib/domain";

type Props = {
  opened: string;
  until: string | null;
  /** Server time, so the first paint matches. */
  now: number;
  /** Counts down every second instead of naming the minutes left. */
  seconds?: boolean;
};

/** Order deadline with the time left. */
export function Deadline({ opened, until, now: first, seconds = false }: Props) {
  const router = useRouter();
  const [now, setNow] = useState(first);
  const end = until ? new Date(until).getTime() : null;

  useEffect(() => {
    if (!end) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      // Wake up just after the next whole second (or 15 seconds) before the deadline, so no number is skipped.
      if (t <= end) timer = setTimeout(tick, ((end - t) % (seconds ? 1000 : 15_000)) + 20);
    };
    timer = setTimeout(tick);
    return () => clearTimeout(timer);
  }, [end, seconds]);

  // Reload the data once when the deadline passes, so ordering closes on screen too.
  const justPassed = end !== null && end >= first && end < now;
  useEffect(() => {
    if (justPassed) router.refresh();
  }, [justPassed, router]);

  if (!until || end === null) return <p className="mt-3 text-muted-foreground">Tanpa batas waktu. Pesan sebelum admin menutup sesi.</p>;
  if (end < now)
    return (
      <p className="mt-3">
        <strong>Batas pesan sudah lewat</strong> pukul {clock(until)}.
      </p>
    );
  const start = new Date(opened).getTime();
  const left = Math.max(0, Math.min(1, (end - now) / Math.max(1, end - start)));
  return (
    <div className="mt-3 max-w-lg">
      <p className="flex flex-wrap justify-between gap-x-4">
        <strong>
          Tutup {seconds ? <span aria-hidden>dalam</span> : timeLeft(end - now)}
          {seconds && <span className="sr-only">{timeLeft(end - now)}</span>}
        </strong>
        <span className="text-muted-foreground">Pesan sebelum pukul {clock(until)}</span>
      </p>
      {seconds && (
        // Screen readers get the minutes above; digits changing every second would only be noise.
        <div aria-hidden className="mt-2 mb-3 flex gap-2">
          {countdown(end - now).map(([value, unit]) => (
            <span key={unit} className="min-w-0 flex-1 rounded-lg border border-mint-deep bg-card py-1.5 text-center leading-tight">
              <span className="block text-2xl leading-tight font-bold text-title tabular-nums">{value}</span>
              <span className="text-sm text-muted-foreground">{unit}</span>
            </span>
          ))}
        </div>
      )}
      <div aria-hidden className="mt-1.5 h-[0.4rem] overflow-hidden rounded-[0.2rem] bg-mint-deep">
        <div className="h-full origin-left bg-brand transition-transform duration-500 ease-soft" style={{ transform: `scaleX(${left.toFixed(3)})` }} />
      </div>
    </div>
  );
}
