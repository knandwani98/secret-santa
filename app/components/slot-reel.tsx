"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PlayerAvatar } from "@/app/components/player-avatar";
import { playRouletteLand, playRouletteTick } from "@/lib/roulette-sound";

export type SpinMember = {
  id: string;
  name: string;
  imageUrl: string | null;
};

const SPIN_MS = 7800;
const HOLD_MS = 1100;

function buildSequence(length: number, winnerIndex: number) {
  const loops = Math.max(8, Math.ceil(28 / Math.max(length, 1)));
  const sequence: number[] = [];
  for (let loop = 0; loop < loops; loop += 1) {
    for (let index = 0; index < length; index += 1) {
      sequence.push(index);
    }
  }
  let cursor = sequence[sequence.length - 1] ?? 0;
  while (cursor !== winnerIndex) {
    cursor = (cursor + 1) % length;
    sequence.push(cursor);
  }
  return sequence;
}

export default function SlotReel({
  members,
  winnerId,
  winnerName,
  onDone,
}: {
  members: SpinMember[];
  winnerId?: string;
  winnerName: string;
  onDone: () => void;
}) {
  const roster = useMemo(() => {
    if (members.length > 0) return members;
    return [{ id: winnerId || "winner", name: winnerName, imageUrl: null }];
  }, [members, winnerId, winnerName]);

  const winnerIndex = Math.max(
    0,
    roster.findIndex((member) =>
      winnerId ? member.id === winnerId : member.name === winnerName,
    ),
  );
  const sequence = useMemo(
    () => buildSequence(roster.length, winnerIndex),
    [roster.length, winnerIndex],
  );

  const [step, setStep] = useState(0);
  const [landed, setLanded] = useState(false);
  const lastTickStep = useRef(-1);
  const featured = roster[sequence[Math.min(step, sequence.length - 1)] ?? winnerIndex];
  const compactOrbit = roster.length > 10;
  const orbitRadius = compactOrbit
    ? Math.min(148, 108 + roster.length * 2)
    : 132;

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setStep(sequence.length - 1);
      setLanded(true);
      playRouletteLand();
      const done = window.setTimeout(onDone, 700);
      return () => window.clearTimeout(done);
    }

    const start = performance.now();
    let frame = 0;
    let hold = 0;
    lastTickStep.current = -1;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / SPIN_MS);
      const eased = 1 - (1 - progress) ** 3;
      const nextStep = Math.min(
        sequence.length - 1,
        Math.floor(eased * sequence.length),
      );
      if (nextStep !== lastTickStep.current) {
        lastTickStep.current = nextStep;
        playRouletteTick(progress);
      }
      setStep(nextStep);
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
        return;
      }
      setStep(sequence.length - 1);
      setLanded(true);
      playRouletteLand();
      hold = window.setTimeout(onDone, HOLD_MS);
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(hold);
    };
  }, [onDone, sequence.length]);

  return (
    <div className="flex w-full max-w-lg flex-col items-center text-center">
      <p className="label">{landed ? "Your match" : "Meet the team"}</p>
      <h2 className="display mt-2 text-[28px] sm:text-[34px]">
        {landed ? "It's a match" : "Spinning through everyone"}
      </h2>

      <div
        className="relative mt-6 flex items-center justify-center"
        style={{ width: orbitRadius * 2 + 64, height: orbitRadius * 2 + 64 }}
      >
        <div
          className={`absolute inset-[22px] rounded-full border border-dashed border-accent-edge ${
            landed ? "" : "animate-[spin_10s_linear_infinite]"
          }`}
        />
        {roster.map((member, index) => {
          const angle = (index / roster.length) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(angle) * orbitRadius;
          const y = Math.sin(angle) * orbitRadius;
          const active = featured.id === member.id;
          return (
            <div
              key={member.id}
              className={`absolute left-1/2 top-1/2 transition-transform duration-150 ${
                active ? "z-10" : "opacity-80"
              }`}
              style={{
                transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${
                  active ? 1.14 : 1
                })`,
              }}
            >
              <span
                className={`block rounded-full p-[3px] ${
                  active
                    ? "bg-white shadow-panel ring-2 ring-accent"
                    : "bg-white/90 ring-1 ring-line"
                }`}
              >
                <PlayerAvatar
                  name={member.name}
                  imageUrl={member.imageUrl}
                  size={compactOrbit ? "sm" : "md"}
                />
              </span>
            </div>
          );
        })}

        <div
          className={`relative z-20 flex w-[168px] flex-col items-center transition-transform duration-200 ${
            landed ? "scale-105" : ""
          }`}
        >
          <span
            className={`rounded-full p-[4px] ${
              landed ? "bg-white shadow-panel ring-2 ring-accent" : "bg-white ring-1 ring-line"
            }`}
          >
            <PlayerAvatar
              name={featured.name}
              imageUrl={featured.imageUrl}
              size="lg"
            />
          </span>
          <p
            aria-live="polite"
            className="display mt-3 max-w-[168px] text-center text-[20px] leading-[24px]"
          >
            {featured.name}
          </p>
        </div>
      </div>

      <ul className="mt-4 flex max-w-md flex-wrap items-center justify-center gap-2">
        {roster.map((member) => {
          const active = featured.id === member.id;
          return (
            <li
              key={member.id}
              className={`flex items-center gap-2 rounded-full border px-2 py-1 transition-colors ${
                active
                  ? "border-accent-edge bg-accent-wash"
                  : "border-line bg-white"
              }`}
            >
              <PlayerAvatar
                name={member.name}
                imageUrl={member.imageUrl}
                size="sm"
              />
              <span
                className={`max-w-[120px] truncate pr-1 text-[12px] font-semibold ${
                  active ? "text-accent-strong" : "text-muted"
                }`}
              >
                {member.name}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
