import {
  clearInviteCookie,
  readInviteCookie,
  requireGoogleIdentity,
} from "@/lib/auth";
import { jsonError } from "@/lib/errors";
import { claimInvite, GameError } from "@/lib/game";
import { handleGameError } from "@/lib/guard";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!rateLimit(`invite:${clientIp(request)}`, 40, 60_000)) {
    return jsonError("Too many requests.", 429);
  }

  const identity = await requireGoogleIdentity();
  if (!identity) return jsonError("Sign in with Google to continue.", 401);

  const body = (await request.json().catch(() => ({}))) as { token?: unknown };
  const token =
    (typeof body.token === "string" && body.token) || (await readInviteCookie());
  if (!token) return jsonError("Invite not found.", 404);

  try {
    const { room } = await claimInvite(token, identity);
    await clearInviteCookie();
    return Response.json({ roomId: room.id, status: room.status });
  } catch (error) {
    if (error instanceof GameError && (error.status === 404 || error.status === 409)) {
      await clearInviteCookie();
    }
    return handleGameError(error);
  }
}

export async function DELETE() {
  await clearInviteCookie();
  return Response.json({ ok: true });
}
