"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-full w-full flex-1 flex-col items-center justify-center px-[20px] text-center">
      <h1 className="display text-[28px] leading-[1.1] sm:text-[36px]">
        Something went wrong
      </h1>
      <p className="mt-[12px] max-w-[420px] text-[15px] leading-[24px] text-muted">
        Try again, or go back home.
      </p>
      <div className="mt-[24px] flex w-full max-w-sm gap-[10px] sm:w-auto">
        <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={() => retry()}>
          Try again
        </button>
        <Link href="/" className="btn-outline flex-1 sm:flex-none">
          Go home
        </Link>
      </div>
    </div>
  );
}
