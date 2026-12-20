import { NavLink } from "@/app/components/nav-link";

export function LogoMark({ className = "h-[32px] w-[32px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect x="10" y="22" width="52" height="40" rx="10" fill="#f3e0a8" />
      <rect x="10" y="22" width="52" height="14" rx="6" fill="#d4af37" />
      <rect x="32" y="22" width="8" height="40" fill="#b8860b" />
      <path
        d="M36 22c-8-12-20-10-20-2 0 6 8 8 20 2Z"
        fill="#e8c547"
      />
      <path
        d="M36 22c8-12 20-10 20-2 0 6-8 8-20 2Z"
        fill="#b8860b"
      />
      <circle cx="36" cy="22" r="4.5" fill="#ffffff" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <NavLink href={href} className="inline-flex select-none items-center gap-[5px]">
      <LogoMark />
      <span className="display text-[18px] leading-[24px]">Secret Santa</span>
    </NavLink>
  );
}

export function Loader({
  label = "Loading…",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-[10px] p-[24px] ${className || "min-h-[240px]"}`}
    >
      <LogoMark className="h-[64px] w-[64px] animate-pulse" />
      <p className="text-[13px] font-medium text-muted">{label}</p>
    </div>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="rounded-[10px] border border-[#fecaca] bg-danger-soft/50 px-[12px] py-[8px] text-[12px] font-medium text-danger-ink"
      role="alert"
    >
      {children}
    </p>
  );
}
