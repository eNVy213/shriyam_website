import Link from "next/link";
import { ArrowLeft, Leaf } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-20 text-center">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-10">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
          <Leaf className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="text-sm font-semibold uppercase tracking-widest text-accent">
          404 Error
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-text-secondary">
          The page you&apos;re looking for could not be found or may have been
          moved. Let&apos;s guide you back to Shriyam Ayurvedic.
        </p>

        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
