"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useLinkStatus } from "next/link";
import { toast } from "@/app/components/toast";

function NavigationPending({ label }: { label: string }) {
  const { pending } = useLinkStatus();

  useEffect(() => {
    if (!pending) return;
    const id = toast.loading(label);
    return () => toast.dismiss(id);
  }, [pending, label]);

  return null;
}

export function NavLink({
  href,
  className,
  children,
  loadingLabel = "Loading…",
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  loadingLabel?: string;
}) {
  return (
    <Link href={href} className={className}>
      {children}
      <NavigationPending label={loadingLabel} />
    </Link>
  );
}
