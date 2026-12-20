"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { NavLink } from "@/app/components/nav-link";
import { PlayerAvatar } from "@/app/components/player-avatar";
import MatchReveal from "./match-reveal";

type RoomPlayer = {
  id: string;
  name: string;
  claimed: boolean;
  googleEmail: string | null;
  imageUrl: string | null;
  blockedPlayerId: string | null;
};

type RoomView = {
  id: string;
  name: string;
  status: string;
  isAdmin: boolean;
  me: { id: string; name: string; revealed: boolean };
  players: RoomPlayer[];
  match: { id: string; name: string } | null;
};

export default function PlayerRoom({ initialRoom }: { initialRoom: RoomView }) {
  const [room] = useState(initialRoom);
  const [match, setMatch] = useState(initialRoom.match);
  const [showPlayers, setShowPlayers] = useState(false);
  const started = room.status === "started";
  const reelMembers = room.players.map((player) => ({
    id: player.id,
    name: player.name,
    imageUrl: player.imageUrl,
  }));

  if (started && match && !showPlayers) {
    return (
      <MatchReveal
        roomId={room.id}
        members={reelMembers}
        initialMatch={match}
        onShowPlayers={() => setShowPlayers(true)}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-[12px] py-8 sm:px-[24px]">
      <header className="mb-6 flex items-center gap-3">
        <NavLink
          href="/"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-muted transition-colors hover:bg-hover hover:text-ink"
          loadingLabel="Loading…"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="sr-only">Back</span>
        </NavLink>
        <div className="min-w-0 flex-1">
          <h1 className="display truncate text-3xl">{room.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {room.players.length} players · {room.status}
          </p>
        </div>
        {room.isAdmin ? (
          <NavLink
            href={`/admin/${room.id}`}
            className="text-sm font-semibold text-accent hover:text-accent-strong"
            loadingLabel="Loading lobby…"
          >
            Admin lobby
          </NavLink>
        ) : null}
      </header>

      {!started || match ? (
        <>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {room.players.map((player) => {
              const blockedName = room.players.find(
                (other) => other.id === player.blockedPlayerId,
              )?.name;

              return (
                <li
                  key={player.id}
                  className="rounded-[20px] border border-line bg-white p-4 shadow-chip"
                >
                  <div className="flex items-start gap-3">
                    <PlayerAvatar name={player.name} imageUrl={player.imageUrl} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-ink">{player.name}</p>
                        {!player.claimed ? (
                          <span className="rounded-full bg-subtle px-2 py-[2px] text-[11px] font-semibold text-muted">
                            Unclaimed
                          </span>
                        ) : null}
                      </div>
                      {player.claimed && player.googleEmail ? (
                        <p className="mt-1 truncate text-sm text-muted">
                          {player.googleEmail}
                        </p>
                      ) : null}
                      {blockedName ? (
                        <p className="mt-1 text-sm text-muted">
                          Can&apos;t get {blockedName}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {!started ? (
            <p className="mt-6 text-center text-muted">
              Waiting for the admin to start the draw.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setShowPlayers(false)}
              className="btn-primary mt-6 w-full"
            >
              See your match
            </button>
          )}
        </>
      ) : (
        <MatchReveal
          roomId={room.id}
          members={reelMembers}
          initialMatch={null}
          onRevealed={setMatch}
        />
      )}
    </div>
  );
}
