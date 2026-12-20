import { Suspense } from "react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Logo } from "@/app/components/logo";

export function AppHeader() {
  return (
    <header className="sticky top-[12px] z-30 mx-auto mt-[12px] w-full max-w-6xl px-[12px] sm:px-[24px]">
      <div className="flex items-center justify-between gap-[12px] rounded-full border border-white bg-white/85 py-[8px] pl-[18px] pr-[8px] shadow-[0_10px_30px_-14px_rgba(26,50,79,0.3)] backdrop-blur-md">
        <Logo />
        <div className="flex min-h-[36px] items-center">
          <Suspense>
            <Show when="signed-out">
              <div className="flex items-center gap-[10px]">
                <SignInButton>
                  <button type="button" className="text-[13px] font-semibold text-muted hover:text-ink">
                    Sign in
                  </button>
                </SignInButton>
                <SignUpButton>
                  <button type="button" className="btn-primary btn-sm">
                    Sign up
                  </button>
                </SignUpButton>
              </div>
            </Show>
            <Show when="signed-in">
              <UserButton />
            </Show>
          </Suspense>
        </div>
      </div>
    </header>
  );
}
