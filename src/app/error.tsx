"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-20 text-center">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-10">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Something Went Wrong
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-text-secondary">
          We encountered an unexpected issue while loading this page. Please try
          again or return to the homepage.
        </p>

        {error.digest ? (
          <p className="mt-3 text-xs text-text-secondary">
            Reference: <code className="font-mono">{error.digest}</code>
          </p>
        ) : null}

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </button>

          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-lg border border-border bg-secondary px-5 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-border/60 sm:w-auto"
          >
            Return Home
          </Link>
        </div>
      </div>
    </main>
  );
}
