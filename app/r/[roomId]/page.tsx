import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShell } from "@/app/components/app-shell";
import PlayerRoom from "@/app/components/player-room";
import { LoadingToast } from "@/app/components/toast";
import { getOwnMatch, toPlayerRoom } from "@/lib/game";
import { requireRoomPlayer } from "@/lib/guard";

async function RoomLoader({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const result = await requireRoomPlayer(roomId);
  if (!result.ok) {
    if (result.error.status === 404) notFound();
    const body = (await result.error.json()) as { error?: string };
    const message = body.error || "Could not open this room.";
    return (
      <div className="flex flex-1 items-center justify-center px-5 text-center text-ink">
        {message}
      </div>
    );
  }

  const match = await getOwnMatch(result.player);
  return (
    <PlayerRoom
      initialRoom={{
        ...toPlayerRoom(result.room, result.roster, result.player),
        match,
        isAdmin: result.room.adminGoogleSub === result.identity.googleSub,
      }}
    />
  );
}

export default function RoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<LoadingToast label="Loading room…" />}>
        <RoomLoader params={params} />
      </Suspense>
    </AppShell>
  );
}
