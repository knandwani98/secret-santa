"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function ResumeInvite() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function resume() {
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const result = await api<{ roomId: string }>("/api/invites/claim", {
            method: "POST",
            body: JSON.stringify({}),
          });
          if (!cancelled) router.replace(`/r/${result.roomId}`);
          return;
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          const retry =
            message.includes("Sign in with Google") && attempt < 3;
          if (!retry) return;
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    }

    void resume();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return null;
}
