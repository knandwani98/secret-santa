"use client";

import { FormEvent, useLayoutEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Ban, Check, Copy, MoreHorizontal, Trash2 } from "lucide-react";
import { NavLink } from "@/app/components/nav-link";
import { ErrorNote } from "@/app/components/logo";
import { PlayerAvatar } from "@/app/components/player-avatar";
import { toast } from "@/app/components/toast";
import { api } from "@/lib/api";

type AdminPlayer = {
  id: string;
  name: string;
  inviteToken: string;
  claimed: boolean;
  googleEmail: string | null;
  imageUrl: string | null;
  blockedPlayerId: string | null;
  isAdminSlot: boolean;
};

type AdminRoom = {
  id: string;
  name: string;
  status: string;
  players: AdminPlayer[];
};

type PendingAction =
  | { type: "add" }
  | { type: "remove"; playerId: string }
  | { type: "block"; playerId: string }
  | { type: "rename" }
  | { type: "delete" }
  | { type: "start" };

export default function AdminLobby({
  initialRoom,
}: {
  initialRoom: AdminRoom;
}) {
  const router = useRouter();
  const [room, setRoom] = useState(initialRoom);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [blockMenu, setBlockMenu] = useState<string | null>(null);
  const [groupMenu, setGroupMenu] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(initialRoom.name);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const origin = useMemo(
    () => (typeof window === "undefined" ? "" : window.location.origin),
    [],
  );
  const busy = pending !== null;

  useLayoutEffect(() => {
    return () => {
      setBlockMenu(null);
      setGroupMenu(false);
    };
  }, []);

  async function runAction(
    action: PendingAction,
    loadingMessage: string,
    work: () => Promise<void>,
    failMessage: string,
  ) {
    if (busy) return;
    const previous = room;
    setPending(action);
    setError("");
    const toastId = toast.loading(loadingMessage);
    try {
      await work();
    } catch (err) {
      setRoom(previous);
      const message = err instanceof Error ? err.message : failMessage;
      setError(message);
      toast.error(message);
    } finally {
      toast.dismiss(toastId);
      setPending(null);
    }
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;
    await runAction(
      { type: "add" },
      "Adding player…",
      async () => {
        const data = await api<AdminRoom>(`/api/rooms/${room.id}/players`, {
          method: "POST",
          body: JSON.stringify({ name: nextName }),
        });
        setRoom(data);
        setName("");
      },
      "Could not add that player.",
    );
  }

  async function handleRemove(playerId: string) {
    await runAction(
      { type: "remove", playerId },
      "Removing player…",
      async () => {
        setRoom((current) => ({
          ...current,
          players: current.players
            .filter((player) => player.id !== playerId)
            .map((player) =>
              player.blockedPlayerId === playerId
                ? { ...player, blockedPlayerId: null }
                : player,
            ),
        }));
        const data = await api<AdminRoom>(
          `/api/rooms/${room.id}/players/${playerId}`,
          { method: "DELETE" },
        );
        setRoom(data);
      },
      "Could not remove that player.",
    );
  }

  async function handleBlock(playerId: string, blockedPlayerId: string) {
    setBlockMenu(null);
    await runAction(
      { type: "block", playerId },
      "Saving block…",
      async () => {
        setRoom((current) => ({
          ...current,
          players: current.players.map((player) =>
            player.id === playerId
              ? { ...player, blockedPlayerId: blockedPlayerId || null }
              : player,
          ),
        }));
        const data = await api<AdminRoom>(
          `/api/rooms/${room.id}/players/${playerId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              blockedPlayerId: blockedPlayerId || null,
              bothWays: false,
            }),
          },
        );
        setRoom(data);
      },
      "Could not save that block.",
    );
  }

  async function copyLink(token: string) {
    if (!token) return;
    await navigator.clipboard.writeText(`${origin}/i/${token}`);
    setCopied(token);
    toast.success("Invite link copied");
    window.setTimeout(() => setCopied(null), 1500);
  }

  async function handleRename(event: FormEvent) {
    event.preventDefault();
    await runAction(
      { type: "rename" },
      "Saving group…",
      async () => {
        setRoom((current) => ({ ...current, name: editName }));
        setEditOpen(false);
        const data = await api<AdminRoom>(`/api/rooms/${room.id}`, {
          method: "PATCH",
          body: JSON.stringify({ name: editName }),
        });
        setRoom(data);
      },
      "Could not rename the group.",
    );
  }

  async function handleDelete() {
    await runAction(
      { type: "delete" },
      "Deleting group…",
      async () => {
        await api<{ ok: boolean }>(`/api/rooms/${room.id}`, { method: "DELETE" });
        router.push("/");
      },
      "Could not delete the group.",
    );
  }

  async function handleStart() {
    const unclaimed = room.players.filter((player) => !player.claimed).length;
    if (unclaimed > 0) {
      const ok = window.confirm(
        `${unclaimed} slot${unclaimed === 1 ? " is" : "s are"} not claimed yet. Start anyway?`,
      );
      if (!ok) return;
    }
    await runAction(
      { type: "start" },
      "Starting draw…",
      async () => {
        await api<AdminRoom>(`/api/rooms/${room.id}/start`, {
          method: "POST",
        });
        router.push(`/r/${room.id}`);
      },
      "Could not start the draw.",
    );
  }

  const open = room.status === "open";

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
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setBlockMenu(null);
              setGroupMenu((current) => !current);
            }}
            aria-expanded={groupMenu}
            aria-label="Group actions"
            title="Group actions"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {groupMenu ? (
            <div className="absolute right-0 top-[42px] z-20 min-w-[160px] rounded-[16px] border border-line bg-white p-2 shadow-panel">
              <button
                type="button"
                onClick={() => {
                  setGroupMenu(false);
                  setEditName(room.name);
                  setEditOpen(true);
                }}
                className="flex w-full rounded-[10px] px-2 py-2 text-left text-sm text-ink hover:bg-hover"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupMenu(false);
                  setDeleteOpen(true);
                }}
                className="flex w-full rounded-[10px] px-2 py-2 text-left text-sm text-danger hover:bg-danger-soft"
              >
                Delete group
              </button>
            </div>
          ) : null}
        </div>
      </header>

      {open ? (
        <form onSubmit={handleAdd} className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Add a player name"
            className="field flex-1"
          />
          <button type="submit" className="btn-primary sm:px-5">
            Add slot
          </button>
        </form>
      ) : null}

      {error ? (
        <div className="mb-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      ) : null}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {room.players.map((player) => {
          const blockedName = room.players.find(
            (other) => other.id === player.blockedPlayerId,
          )?.name;
          const menuOpen = blockMenu === player.id;

          return (
            <li
              key={player.id}
              className="rounded-[20px] border border-line bg-white p-4 shadow-chip"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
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
                      <p className="mt-1 text-sm text-muted">Can&apos;t get {blockedName}</p>
                    ) : null}
                  </div>
                </div>

                <div className="relative ml-auto flex shrink-0 items-center gap-1">
                  {open ? (
                    <button
                      type="button"
                      onClick={() =>
                        setBlockMenu((current) =>
                          current === player.id ? null : player.id,
                        )
                      }
                      aria-expanded={menuOpen}
                      aria-label={
                        blockedName
                          ? `Can't get ${blockedName}`
                          : `Set who ${player.name} can't get`
                      }
                      title={
                        blockedName
                          ? `Can't get ${blockedName}`
                          : `Set who ${player.name} can't get`
                      }
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        blockedName
                          ? "border-accent-edge bg-accent-wash text-accent"
                          : "border-line bg-white text-muted hover:bg-hover hover:text-ink"
                      }`}
                    >
                      <Ban className="h-4 w-4" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => copyLink(player.inviteToken)}
                    aria-label={
                      copied === player.inviteToken
                        ? `Copied invite link for ${player.name}`
                        : `Copy invite link for ${player.name}`
                    }
                    title={copied === player.inviteToken ? "Copied" : "Copy invite link"}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                      copied === player.inviteToken
                        ? "border-accent-edge bg-accent-wash text-accent"
                        : "border-line bg-white text-muted hover:bg-hover hover:text-ink"
                    }`}
                  >
                    {copied === player.inviteToken ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  {open && !player.isAdminSlot ? (
                    <button
                      type="button"
                      onClick={() => handleRemove(player.id)}
                      aria-label={`Remove ${player.name}`}
                      title={`Remove ${player.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-danger transition-colors hover:bg-danger-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}

                  {open && menuOpen ? (
                    <div className="absolute right-0 top-[42px] z-10 min-w-[180px] rounded-[16px] border border-line bg-white p-2 shadow-panel">
                      <p className="px-2 py-1 text-[11px] font-semibold text-muted">
                        Can&apos;t get
                      </p>
                      <button
                        type="button"
                        onClick={() => handleBlock(player.id, "")}
                        className={`flex w-full rounded-[10px] px-2 py-2 text-left text-sm ${
                          !player.blockedPlayerId
                            ? "bg-accent-wash font-semibold text-accent"
                            : "text-ink hover:bg-hover"
                        }`}
                      >
                        None
                      </button>
                      {room.players
                        .filter((other) => other.id !== player.id)
                        .map((other) => (
                          <button
                            key={other.id}
                            type="button"
                            onClick={() => handleBlock(player.id, other.id)}
                            className={`flex w-full rounded-[10px] px-2 py-2 text-left text-sm ${
                              player.blockedPlayerId === other.id
                                ? "bg-accent-wash font-semibold text-accent"
                                : "text-ink hover:bg-hover"
                            }`}
                          >
                            {other.name}
                          </button>
                        ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {open ? (
        <button
          type="button"
          onClick={handleStart}
          disabled={room.players.length < 3}
          className="btn-primary mt-6 w-full"
        >
          Start game
        </button>
      ) : (
        <NavLink
          href={`/r/${room.id}`}
          className="btn-primary mt-6 w-full"
          loadingLabel="Loading your match…"
        >
          See your match
        </NavLink>
      )}

      {editOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-paper/85 px-5 backdrop-blur-sm">
          <form
            onSubmit={handleRename}
            className="panel w-full max-w-md p-5 sm:p-6"
          >
            <h2 className="display text-[22px]">Edit group</h2>
            <label className="sr-only" htmlFor="edit-room-name">
              Group name
            </label>
            <input
              id="edit-room-name"
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              className="field mt-4"
              autoFocus
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="btn-outline btn-sm"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary btn-sm">
                Save
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-paper/85 px-5 backdrop-blur-sm">
          <div className="panel w-full max-w-md p-5 sm:p-6">
            <h2 className="display text-[22px]">Delete group?</h2>
            <p className="mt-2 text-sm leading-[22px] text-muted">
              This removes {room.name} and its invite links. This cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="btn-outline btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleDelete();
                }}
                className="btn-danger"
              >
                Delete group
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
