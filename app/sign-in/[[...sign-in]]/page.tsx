import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { AppShell } from "@/app/components/app-shell";
import { LoadingToast } from "@/app/components/toast";

export default function SignInPage() {
  return (
    <AppShell showHeader={false}>
      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <Suspense fallback={<LoadingToast label="Loading sign in…" />}>
          <SignIn />
        </Suspense>
      </div>
    </AppShell>
  );
}
