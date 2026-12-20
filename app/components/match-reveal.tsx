"use client";

import { useCallback, useRef, useState } from "react";
import { ErrorNote } from "@/app/components/logo";
import { toast } from "@/app/components/toast";
import { api } from "@/lib/api";
import SlotReel from "./slot-reel";

export default function MatchReveal({
  roomId,
  names,
  initialMatch,
  onRevealed,
  onShowPlayers,
}: {
  roomId: string;
  names: string[];
  initialMatch: { id: string; name: string } | null;
  onRevealed?: (match: { id: string; name: string }) => void;
  onShowPlayers?: () => void;
}) {
  const [error, setError] = useState("");
  const [revealing, setRevealing] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(initialMatch?.name ?? null);
  const [showResult, setShowResult] = useState(Boolean(initialMatch));
  const winnerRef = useRef(winner);
  winnerRef.current = winner;

  async function handleSpin() {
    if (revealing) return;
    setRevealing(true);
    setError("");
    const toastId = toast.loading("Revealing…");
    try {
      const result = await api<{
        match: { id: string; name: string };
        firstReveal: boolean;
      }>(`/api/rooms/${roomId}/reveal`, { method: "POST" });

      setWinner(result.match.name);
      if (result.firstReveal) {
        setSpinning(true);
        setShowResult(false);
      } else {
        setShowResult(true);
        onRevealed?.(result.match);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not reveal your match.";
      setError(message);
      toast.error(message);
    } finally {
      toast.dismiss(toastId);
      setRevealing(false);
    }
  }

  const finishSpin = useCallback(() => {
    setSpinning(false);
    setShowResult(true);
    const name = winnerRef.current;
    if (name) onRevealed?.({ id: "", name });
  }, [onRevealed]);

  if (spinning && winner) {
    return (
      <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-paper px-5">
        <SlotReel names={names} winner={winner} onDone={finishSpin} />
      </div>
    );
  }

  if (showResult && winner) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-[12px] py-8 sm:px-[24px]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="label">Your match</p>
          <h2 className="display mt-4 text-5xl">{winner}</h2>
          <p className="mt-4 text-muted">Keep it secret.</p>
          {onShowPlayers ? (
            <button
              type="button"
              onClick={onShowPlayers}
              className="btn-outline mt-8"
            >
              See players
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <button
        type="button"
        onClick={handleSpin}
        disabled={revealing}
        className="btn-primary w-full text-lg"
      >
        Spin
      </button>
    </div>
  );
}
