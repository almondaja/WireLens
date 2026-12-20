"use client";

import dynamic from "next/dynamic";

// Client-only: storage-backed state is read in initializers, so SSR would mismatch.
const Workspace = dynamic(() => import("@/components/workspace").then((m) => m.Workspace), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center text-xs text-zinc-500 mono">Loading WireLens…</div>
  ),
});

export default function Home() {
  return <Workspace />;
}

