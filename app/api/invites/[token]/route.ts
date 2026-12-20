import { requireGoogleIdentity } from "@/lib/auth";
import { jsonError } from "@/lib/errors";
import { getPlayerByToken, getRoom } from "@/lib/game";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (!rateLimit(`invite:${clientIp(request)}`, 40, 60_000)) {
    return jsonError("Too many requests.", 429);
  }

  const { token } = await params;
  const player = await getPlayerByToken(token);
  if (!player) return jsonError("Invite not found.", 404);

  const room = await getRoom(player.roomId);
  if (!room) return jsonError("Invite not found.", 404);

  const identity = await requireGoogleIdentity();
  let claim: "unclaimed" | "yours" | "taken" = "unclaimed";
  if (player.googleSub) {
    claim =
      identity && player.googleSub === identity.googleSub ? "yours" : "taken";
  }

  return Response.json({
    slotName: player.name,
    roomId: room.id,
    roomName: room.name,
    roomStatus: room.status,
    claim,
  });
}
