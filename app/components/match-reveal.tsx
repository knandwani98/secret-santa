"use client";

import { useCallback, useRef, useState } from "react";
import { ErrorNote } from "@/app/components/logo";
import { PlayerAvatar } from "@/app/components/player-avatar";
import { toast } from "@/app/components/toast";
import { api } from "@/lib/api";
import { unlockRouletteAudio } from "@/lib/roulette-sound";
import SlotReel, { type SpinMember } from "./slot-reel";

type Match = { id: string; name: string };

export default function MatchReveal({
  roomId,
  members,
  initialMatch,
  onRevealed,
  onShowPlayers,
}: {
  roomId: string;
  members: SpinMember[];
  initialMatch: Match | null;
  onRevealed?: (match: Match) => void;
  onShowPlayers?: () => void;
}) {
  const [error, setError] = useState("");
  const [revealing, setRevealing] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [match, setMatch] = useState<Match | null>(initialMatch);
  const [showResult, setShowResult] = useState(Boolean(initialMatch));
  const matchRef = useRef(match);
  matchRef.current = match;

  const winnerMember = members.find((member) => member.id === match?.id) ?? {
    id: match?.id ?? "winner",
    name: match?.name ?? "",
    imageUrl: null,
  };

  async function handleSpin() {
    if (revealing) return;
    void unlockRouletteAudio();
    setRevealing(true);
    setError("");
    const toastId = toast.loading("Revealing…");
    try {
      const result = await api<{
        match: Match;
        firstReveal: boolean;
      }>(`/api/rooms/${roomId}/reveal`, { method: "POST" });

      setMatch(result.match);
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
    const revealed = matchRef.current;
    if (revealed) onRevealed?.(revealed);
  }, [onRevealed]);

  if (spinning && match) {
    return (
      <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
        <div className="flex min-h-full items-center justify-center px-5 py-6">
          <SlotReel
            members={members}
            winnerId={match.id}
            winnerName={match.name}
            onDone={finishSpin}
          />
        </div>
      </div>
    );
  }

  if (showResult && match) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-[12px] py-8 sm:px-[24px]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="label">Your match</p>
          <div className="mt-5">
            <PlayerAvatar
              name={winnerMember.name}
              imageUrl={winnerMember.imageUrl}
              size="xl"
            />
          </div>
          <h2 className="display mt-4 text-5xl">{match.name}</h2>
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
    <div className="flex w-full flex-col items-center gap-6">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="w-full rounded-[24px] border border-line bg-white p-5 shadow-chip">
        <p className="label text-center">The team</p>
        <ul className="mt-4 flex flex-wrap items-start justify-center gap-4">
          {members.map((member) => (
            <li key={member.id} className="flex w-[96px] flex-col items-center gap-2">
              <PlayerAvatar
                name={member.name}
                imageUrl={member.imageUrl}
                size="lg"
              />
              <span className="w-full text-center text-[12px] font-semibold leading-[16px] text-ink">
                {member.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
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
