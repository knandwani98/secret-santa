import { AppHeader } from "@/app/components/app-header";

export function AppShell({
  children,
  showHeader = true,
}: {
  children: React.ReactNode;
  showHeader?: boolean;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {showHeader ? <AppHeader /> : null}
      {children}
    </div>
  );
}
