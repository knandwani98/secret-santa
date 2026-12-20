import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { AppShell } from "@/app/components/app-shell";
import { LoadingToast } from "@/app/components/toast";
import { invitePathFromToken, readInviteCookie } from "@/lib/auth";

async function SignUpForm() {
  const inviteHref = invitePathFromToken(await readInviteCookie());
  return (
    <SignUp
      {...(inviteHref
        ? {
            forceRedirectUrl: inviteHref,
            signInForceRedirectUrl: inviteHref,
          }
        : {})}
    />
  );
}

export default function SignUpPage() {
  return (
    <AppShell showHeader={false}>
      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <Suspense fallback={<LoadingToast label="Loading sign up…" />}>
          <SignUpForm />
        </Suspense>
      </div>
    </AppShell>
  );
}
