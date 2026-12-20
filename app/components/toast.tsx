"use client";

import { useEffect, useState } from "react";

type ToastKind = "loading" | "success" | "error";

type ToastItem = {
  id: string;
  message: string;
  kind: ToastKind;
};

type Listener = () => void;

let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();
const timers = new Map<string, number>();

function emit() {
  for (const listener of listeners) listener();
}

function dismiss(id?: string) {
  if (id) {
    const timer = timers.get(id);
    if (timer) window.clearTimeout(timer);
    timers.delete(id);
    toasts = toasts.filter((toast) => toast.id !== id);
  } else {
    for (const timer of timers.values()) window.clearTimeout(timer);
    timers.clear();
    toasts = [];
  }
  emit();
}

function push(kind: ToastKind, message: string, ttl?: number) {
  const id = `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (kind === "loading") {
    toasts = toasts.filter((toast) => toast.kind !== "loading");
  }
  toasts = [...toasts, { id, message, kind }];
  emit();
  if (ttl) {
    timers.set(
      id,
      window.setTimeout(() => dismiss(id), ttl),
    );
  }
  return id;
}

export const toast = {
  loading(message: string) {
    return push("loading", message);
  },
  success(message: string) {
    return push("success", message, 2200);
  },
  error(message: string) {
    return push("error", message, 3200);
  },
  dismiss,
};

export function LoadingToast({ label }: { label: string }) {
  useEffect(() => {
    const id = toast.loading(label);
    return () => toast.dismiss(id);
  }, [label]);
  return null;
}

export function ToastViewport() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(toasts);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex flex-col items-center gap-2 px-4">
      {items.map((item) => (
        <div
          key={item.id}
          role={item.kind === "error" ? "alert" : "status"}
          aria-live={item.kind === "error" ? "assertive" : "polite"}
          className={`pointer-events-auto max-w-sm rounded-full border px-4 py-2 text-sm font-medium shadow-panel ${
            item.kind === "error"
              ? "border-[#fecaca] bg-white text-danger-ink"
              : item.kind === "success"
                ? "border-accent-edge bg-white text-success-ink"
                : "border-line bg-white text-ink"
          }`}
        >
          {item.message}
        </div>
      ))}
    </div>
  );
}
