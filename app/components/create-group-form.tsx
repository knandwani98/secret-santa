"use client";

import { FormEvent, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ErrorNote } from "@/app/components/logo";
import { toast } from "@/app/components/toast";
import { api } from "@/lib/api";

export default function CreateGroupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    return () => setSaving(false);
  }, []);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    const toastId = toast.loading("Creating group…");
    try {
      const room = await api<{ id: string }>("/api/rooms", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      router.push(`/admin/${room.id}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not create the room.";
      setError(message);
      toast.error(message);
      setSaving(false);
    } finally {
      toast.dismiss(toastId);
    }
  }

  return (
    <div className="panel p-[20px] sm:p-[28px]">
      <h1 className="display text-[26px] tracking-[-0.5px]">Create a group</h1>
      <p className="mt-[6px] max-w-[460px] text-[14px] leading-[22px] text-muted">
        Give it a name. You can add people next.
      </p>

      <form onSubmit={handleCreate} className="mt-[20px] flex flex-col gap-[12px] sm:flex-row">
        <label className="sr-only" htmlFor="room-name">
          Room name
        </label>
        <input
          id="room-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Family Christmas"
          className="field sm:flex-1"
        />
        <button type="submit" className="btn-primary sm:px-[24px]">
          Create group
          <ArrowRight className="h-[15px] w-[15px]" />
        </button>
      </form>

      {error ? (
        <div className="mt-[12px]">
          <ErrorNote>{error}</ErrorNote>
        </div>
      ) : null}
    </div>
  );
}
