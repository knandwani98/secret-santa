import { AppShell } from "@/app/components/app-shell";
import { LoadingToast } from "@/app/components/toast";

export function LoadingScreen({
  label = "Loading…",
  showHeader = true,
}: {
  label?: string;
  showHeader?: boolean;
}) {
  return (
    <AppShell showHeader={showHeader}>
      <LoadingToast label={label} />
    </AppShell>
  );
}
