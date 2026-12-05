"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition } from "react";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  return <section className="container-page py-12">
    <div className="card max-w-xl space-y-4">
      <h1 className="font-display text-4xl text-forest">We couldn’t load this page.</h1>
      <p className="text-muted">InternBloom may be temporarily unavailable. Try again in a moment.</p>
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-primary" type="button" onClick={() => startTransition(() => { router.refresh(); reset(); })}>Try again</button>
        <Link href="/" className="btn btn-secondary">Go home</Link>
      </div>
    </div>
  </section>;
}
