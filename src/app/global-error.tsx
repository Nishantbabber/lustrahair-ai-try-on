"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <div className="max-w-md space-y-4 rounded-xl border border-neutral-200 bg-white p-8 shadow-sm">
            <h1 className="text-xl font-semibold">Service Temporarily Unavailable</h1>
            <p className="text-sm text-neutral-600">
              We are unable to load this experience right now. Please try again in a moment.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
