"use client";

import { useEffect, useMemo, useState } from "react";

const ITEM_HEIGHT = 72;
const SPIN_MS = 10000;
const REEL_LOOPS = 50;

export default function SlotReel({
  names,
  winner,
  onDone,
}: {
  names: string[];
  winner: string;
  onDone: () => void;
}) {
  const reel = useMemo(() => {
    const loop = names.length > 0 ? names : [winner];
    const items: string[] = [];
    for (let i = 0; i < REEL_LOOPS; i += 1) {
      items.push(...loop);
    }
    items.push(winner);
    return items;
  }, [names, winner]);

  const [offset, setOffset] = useState(0);
  const [easing, setEasing] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setEasing(true);
      setOffset((reel.length - 1) * ITEM_HEIGHT);
    });
    const done = window.setTimeout(onDone, SPIN_MS);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(done);
    };
  }, [onDone, reel.length]);

  return (
    <div className="mx-auto h-[72px] w-full max-w-xs overflow-hidden rounded-[24px] border border-accent-edge bg-white shadow-panel">
      <div
        style={{
          transform: `translateY(-${offset}px)`,
          transition: easing
            ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.08, 1)`
            : "none",
        }}
      >
        {reel.map((name, index) => (
          <div
            key={`${name}-${index}`}
            className="flex h-[72px] items-center justify-center text-2xl font-semibold text-ink"
          >
            {name}
          </div>
        ))}
      </div>
    </div>
  );
}
