import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShell } from "@/app/components/app-shell";
import InvitePanel from "@/app/components/invite-panel";
import { LoadingToast } from "@/app/components/toast";
import { readInviteCookie, requireGoogleIdentity } from "@/lib/auth";
import { getPlayerByToken, getRoom } from "@/lib/game";

async function InviteLoader({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const player = await getPlayerByToken(token);
  if (!player) notFound();

  const room = await getRoom(player.roomId);
  if (!room) notFound();

  const identity = await requireGoogleIdentity();
  let claim: "unclaimed" | "yours" | "taken" = "unclaimed";
  if (player.googleSub) {
    claim =
      identity && player.googleSub === identity.googleSub ? "yours" : "taken";
  }

  const pendingInvite = await readInviteCookie();

  return (
    <InvitePanel
      token={token}
      resume={pendingInvite === token}
      invite={{
        slotName: player.name,
        roomId: room.id,
        roomName: room.name,
        roomStatus: room.status,
        claim,
      }}
    />
  );
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<LoadingToast label="Loading invite…" />}>
        <InviteLoader params={params} />
      </Suspense>
    </AppShell>
  );
}
