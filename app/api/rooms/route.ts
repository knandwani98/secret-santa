import { requireGoogleIdentity } from "@/lib/auth";
import { jsonError } from "@/lib/errors";
import { createRoom, listRoomsForUser } from "@/lib/game";
import { handleGameError, requireIdentity } from "@/lib/guard";

export async function GET() {
  const authResult = await requireIdentity();
  if (!authResult.ok) return authResult.error;
  const rooms = await listRoomsForUser(authResult.identity.googleSub);
  return Response.json({ rooms });
}

export async function POST(request: Request) {
  const identity = await requireGoogleIdentity();
  if (!identity) return jsonError("Sign in with Google to continue.", 401);

  try {
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== "string") {
      return jsonError("Enter a room name.", 400);
    }
    const { room } = await createRoom(identity, body.name);
    return Response.json({ id: room.id });
  } catch (error) {
    return handleGameError(error);
  }
}
