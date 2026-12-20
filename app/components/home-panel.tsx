import { ArrowRight } from "lucide-react";
import { NavLink } from "@/app/components/nav-link";

type RoomSummary = {
  id: string;
  name: string;
  status: string;
  isAdmin: boolean;
  playerCount: number;
};

export default function HomePanel({ rooms }: { rooms: RoomSummary[] }) {
  return (
    <section id="rooms" className="mx-auto w-full max-w-6xl px-[20px] py-[40px] sm:px-[24px] sm:py-[48px]">
      <div className="panel p-[20px] sm:p-[28px]">
        <div className="flex flex-col gap-[12px] sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="display text-[26px] tracking-[-0.5px]">Your groups</h1>
            <p className="mt-[6px] max-w-[460px] text-[14px] leading-[22px] text-muted">
              Open a group, or create a new one.
            </p>
          </div>
          <NavLink
            href="/create"
            className="btn-primary w-full sm:w-auto"
            loadingLabel="Loading…"
          >
            Create a group
            <ArrowRight className="h-[15px] w-[15px]" />
          </NavLink>
        </div>

        {rooms.length > 0 ? (
          <ul className="mt-[24px] flex flex-col gap-[8px]">
            {rooms.map((room) => (
              <li key={room.id}>
                <NavLink
                  href={
                    room.status === "started" || !room.isAdmin
                      ? `/r/${room.id}`
                      : `/admin/${room.id}`
                  }
                  className="flex items-center justify-between gap-3 rounded-[16px] border border-line bg-subtle px-[16px] py-[14px] text-[14px] text-ink transition-colors hover:bg-hover"
                  loadingLabel={
                    room.status === "started" || !room.isAdmin
                      ? "Loading room…"
                      : "Loading lobby…"
                  }
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{room.name}</span>
                    <span className="mt-[2px] block text-[12px] font-medium text-muted">
                      {room.playerCount} {room.playerCount === 1 ? "player" : "players"} · {room.status === "started" ? "Started" : "Waiting"}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] font-medium text-muted">
                    {room.isAdmin ? "Host" : "Joined"}
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-[24px] text-[14px] text-muted">
            You have no groups yet.
          </p>
        )}
      </div>
    </section>
  );
}
