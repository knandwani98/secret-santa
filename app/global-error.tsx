"use client";

import { useEffect } from "react";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export default function GlobalError({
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
    <html lang="en" className={`${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="flex min-h-full w-full flex-1 flex-col items-center justify-center px-[20px] text-center">
          <h1 className="display text-[28px] leading-[1.1] sm:text-[36px]">
            Something went wrong
          </h1>
          <p className="mt-[12px] max-w-[420px] text-[15px] leading-[24px] text-muted">
            Try again, or go back home.
          </p>
          <div className="mt-[24px] flex w-full max-w-sm gap-[10px] sm:w-auto">
            <button
              type="button"
              className="btn-primary flex-1 sm:flex-none"
              onClick={() => retry()}
            >
              Try again
            </button>
            <a href="/" className="btn-outline flex-1 sm:flex-none">
              Go home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
