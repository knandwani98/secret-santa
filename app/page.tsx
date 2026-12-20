import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { ArrowRight } from "lucide-react";
import HomePanel from "./components/home-panel";
import { ResumeInvite } from "./components/resume-invite";
import { NavLink } from "./components/nav-link";
import { HeroNames, HeroSpin, StepDraw, StepInvite, StepRoom, StepSpin } from "./components/illustrations";
import { Logo } from "./components/logo";
import { LoadingToast } from "./components/toast";
import { Navbar } from "./components/navbar";
import { invitePathFromToken, readInviteCookie, requireGoogleIdentity } from "@/lib/auth";
import { listRoomsForUser } from "@/lib/game";

const steps = [
  {
    illustration: StepRoom,
    title: "Create a group",
    body: "Sign in and give the group a name.",
  },
  {
    illustration: StepInvite,
    title: "Add people",
    body: "Add names, then send each person their own link.",
  },
  {
    illustration: StepDraw,
    title: "Start",
    body: "When everyone is in, start the draw.",
  },
  {
    illustration: StepSpin,
    title: "See your match",
    body: "Each person sees only the name they got.",
  },
];

function Landing() {
  return (
    <>
      <main className="flex-1">
        <section className="relative mx-auto w-full max-w-6xl px-[20px] pb-[40px] pt-[56px] sm:px-[24px] sm:pt-[80px]">
          <HeroNames className="absolute left-[-48px] top-[150px] hidden w-[220px] lg:block xl:left-[-24px] xl:top-[96px] xl:w-[340px]" />
          <HeroSpin className="absolute right-[-32px] top-[110px] hidden w-[190px] lg:block xl:right-[8px] xl:top-[40px] xl:w-[290px]" />
          <div className="relative mx-auto flex max-w-[660px] flex-col items-center text-center">
            <h1 className="display text-[44px] leading-[1.02] sm:text-[64px]">
              Draw names. Keep it secret.
            </h1>
            <p className="mt-[20px] max-w-[540px] rounded-[16px] bg-white/70 px-[18px] py-[12px] text-[17px] leading-[27px] text-muted backdrop-blur-sm">
              Make a group, send each person a link, and everyone sees only the name they got.
            </p>
            <div className="mt-[28px] flex w-full max-w-sm gap-[10px] sm:w-auto sm:max-w-none">
              <NavLink
                href="/sign-up"
                className="btn-primary flex-1 sm:flex-none sm:px-[24px]"
                loadingLabel="Loading sign up…"
              >
                <span>Get started</span>
                <ArrowRight className="h-[15px] w-[15px]" />
              </NavLink>
              <a href="#how" className="btn-outline flex-1 px-[18px] sm:flex-none sm:px-[24px]">
                How it works
              </a>
            </div>
            <div className="mt-[28px] flex w-full items-end justify-center gap-[8px] lg:hidden">
              <HeroNames className="w-[46%] max-w-[200px]" />
              <HeroSpin className="w-[40%] max-w-[170px]" />
            </div>
          </div>
        </section>

        <section id="how" className="border-t border-line/70">
          <div className="mx-auto w-full max-w-6xl px-[20px] py-[56px] sm:px-[24px]">
            <h2 className="display text-center text-[32px] leading-[1.1] sm:text-[42px]">How it works</h2>
            <ol className="mt-[32px] grid gap-[16px] sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => {
                const Illustration = step.illustration;
                return (
                  <li
                    key={step.title}
                    className="flex flex-col gap-[12px] rounded-[24px] border border-line bg-white p-[16px] sm:p-[18px]"
                  >
                    <Illustration />
                    <div className="mt-[6px] flex items-center gap-[10px]">
                      <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-accent-wash text-[12px] font-bold text-accent-strong ring-1 ring-accent-edge">
                        {index + 1}
                      </span>
                      <h3 className="display text-[18px] tracking-[-0.4px]">{step.title}</h3>
                    </div>
                    <p className="text-[14px] leading-[22px] text-muted">{step.body}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-[16px] px-[20px] py-[24px] text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-[24px]">
          <Logo />
          <nav aria-label="Footer" className="flex gap-[18px] font-semibold">
            <a href="#how" className="hover:text-ink">
              How it works
            </a>
            <NavLink href="/sign-in" className="hover:text-ink" loadingLabel="Loading sign in…">
              Sign in
            </NavLink>
          </nav>
        </div>
      </footer>
    </>
  );
}

async function Dashboard() {
  const identity = await requireGoogleIdentity();
  const rooms = identity ? await listRoomsForUser(identity.googleSub) : [];
  const pendingInvite = invitePathFromToken(await readInviteCookie());
  return (
    <main className="flex-1">
      {pendingInvite ? <ResumeInvite /> : null}
      <HomePanel rooms={rooms} />
    </main>
  );
}

async function HomeGate() {
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) return <Landing />;
  return <Dashboard />;
}

export default function Home() {
  return (
    <div className="flex min-h-full w-full flex-col overflow-x-clip">
      <Navbar />
      <Suspense fallback={<LoadingToast label="Loading…" />}>
        <HomeGate />
      </Suspense>
    </div>
  );
}
