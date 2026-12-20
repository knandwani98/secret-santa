import { Suspense } from "react";
import { notFound } from "next/navigation";
import AdminLobby from "@/app/components/admin-lobby";
import { AppShell } from "@/app/components/app-shell";
import { LoadingToast } from "@/app/components/toast";
import { toAdminLobby } from "@/lib/game";
import { requireAdmin } from "@/lib/guard";

async function AdminLobbyLoader({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const result = await requireAdmin(roomId);
  if (!result.ok) {
    if (result.error.status === 404) notFound();
    const body = (await result.error.json()) as { error?: string };
    const message = body.error || "Could not open the lobby.";
    return (
      <div className="flex flex-1 items-center justify-center px-5 text-center text-ink">
        {message}
      </div>
    );
  }

  return <AdminLobby initialRoom={toAdminLobby(result.room, result.roster)} />;
}

export default function AdminPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<LoadingToast label="Loading lobby…" />}>
        <AdminLobbyLoader params={params} />
      </Suspense>
    </AppShell>
  );
}
