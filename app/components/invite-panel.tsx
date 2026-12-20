"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { ErrorNote } from "@/app/components/logo";
import { toast } from "@/app/components/toast";
import { api } from "@/lib/api";

type InviteState = {
  slotName: string;
  roomId: string;
  roomName: string;
  roomStatus: string;
  claim: "unclaimed" | "yours" | "taken";
};

export default function InvitePanel({
  token,
  invite,
  resume,
}: {
  token: string;
  invite: InviteState;
  resume: boolean;
}) {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const claiming = useRef(false);
  const inviteHref = `/i/${token}`;
  const canJoin =
    invite.claim !== "taken" &&
    !(invite.roomStatus === "started" && invite.claim === "unclaimed");

  useEffect(() => {
    if (isLoaded) return;
    const id = toast.loading("Loading…");
    return () => toast.dismiss(id);
  }, [isLoaded]);

  useEffect(() => {
    if (canJoin) {
      void api(`/api/invites/${token}/prepare`, { method: "POST" }).catch(() => {});
      return;
    }
    void fetch("/api/invites/claim", {
      method: "DELETE",
      credentials: "include",
    }).catch(() => {});
  }, [canJoin, token]);

  async function claim() {
    if (claiming.current) return;
    claiming.current = true;
    setBusy(true);
    setError("");
    const toastId = toast.loading(
      invite.claim === "yours" ? "Opening room…" : "Joining…",
    );
    try {
      const result = await api<{ roomId: string }>("/api/invites/claim", {
        method: "POST",
        body: JSON.stringify({ token }),
      });
      router.replace(`/r/${result.roomId}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not claim this invite.";
      setError(message);
      toast.error(message);
      claiming.current = false;
      setBusy(false);
    } finally {
      toast.dismiss(toastId);
    }
  }

  useEffect(() => {
    if (!resume || !isLoaded || !isSignedIn || !canJoin) return;
    void claim();
    // Finish joining after Clerk returns the invited user to this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canJoin, isLoaded, isSignedIn, resume]);

  async function prepareSignIn() {
    if (busy) return;
    setBusy(true);
    setError("");
    const toastId = toast.loading("Continuing…");
    try {
      await api(`/api/invites/${token}/prepare`, { method: "POST" });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not start sign in.";
      setError(message);
      toast.error(message);
    } finally {
      toast.dismiss(toastId);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-[12px] py-10 text-center sm:px-[24px]">
      <p className="label">{invite.roomName}</p>
      <h1 className="display mt-3 text-4xl">
        You&apos;re invited as {invite.slotName}
      </h1>

      {invite.claim === "taken" ? (
        <p className="mt-6 text-lg text-ink">This invite has already been used.</p>
      ) : invite.roomStatus === "started" && invite.claim === "unclaimed" ? (
        <p className="mt-6 text-lg text-ink">This room has already started.</p>
      ) : !isLoaded ? null : isSignedIn ? (
        <button
          type="button"
          onClick={() => {
            void claim();
          }}
          className="btn-primary mt-8 w-full"
        >
          {invite.claim === "yours" ? "Open room" : "Claim this slot"}
        </button>
      ) : (
        <SignInButton
          mode="modal"
          forceRedirectUrl={inviteHref}
          signUpForceRedirectUrl={inviteHref}
        >
          <button
            type="button"
            onClick={() => prepareSignIn()}
            className="btn-primary mt-8 w-full"
          >
            Continue with Google
          </button>
        </SignInButton>
      )}

      {error ? (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      ) : null}
    </div>
  );
}
