"use client";

import "./globals.css";

export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="en"><body>
    <main className="container-page py-16">
      <div className="card max-w-xl space-y-4">
        <h1 className="font-display text-4xl text-forest">InternBloom is temporarily unavailable.</h1>
        <p className="text-muted">Please try again in a moment.</p>
        <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
      </div>
    </main>
  </body></html>;
}
