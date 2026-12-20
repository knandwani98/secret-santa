import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import CreateGroupForm from "@/app/components/create-group-form";
import { LoadingToast } from "@/app/components/toast";
import { Navbar } from "@/app/components/navbar";

async function CreateGate() {
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) redirect("/sign-in");
  return <CreateGroupForm />;
}

export default function CreatePage() {
  return (
    <div className="flex min-h-full w-full flex-col overflow-x-clip">
      <Navbar />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-[20px] py-[40px] sm:px-[24px] sm:py-[48px]">
        <Suspense fallback={<LoadingToast label="Loading…" />}>
          <CreateGate />
        </Suspense>
      </main>
    </div>
  );
}
