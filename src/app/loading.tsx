export default function Loading() {
  return (
    <div
      className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-20"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-11 w-11">
          <div className="absolute inset-0 rounded-full border-4 border-secondary" />
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
        <p className="text-sm font-medium tracking-wide text-text-secondary">
          Loading Shriyam Ayurvedic...
        </p>
      </div>
    </div>
  );
}
