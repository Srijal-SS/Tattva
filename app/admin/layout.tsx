"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDemo } from "@/lib/demo-context";

const links = [
  { href: "/admin", label: "Lessons", long: "Lessons" },
  { href: "/admin/write", label: "Write", long: "Write a lesson" },
  { href: "/admin/insights", label: "Insights", long: "Insights" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready, isDemo, isAdmin } = useDemo();

  if (ready && !isDemo && !isAdmin) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 text-center">
        <Image src="/logo.png" alt="" width={44} height={44} />
        <h1 className="mt-5 text-3xl font-semibold">Studio is for authors</h1>
        <p className="mt-2 text-text-secondary">
          This account doesn&apos;t have Studio editing access. You can still play every published lesson in the app.
        </p>
        <Link
          href="/learn"
          className="mt-7 inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 font-semibold text-text-inverse hover:bg-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to lessons
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <Link href="/admin" className="flex items-center gap-2.5 font-display text-xl font-semibold">
              <Image src="/logo.png" alt="" width={36} height={36} className="h-9 w-9" priority />
              <span className="sr-only sm:not-sr-only">Studio</span>
            </Link>
            <nav aria-label="Studio" className="flex h-16 items-stretch sm:gap-1">
              {links.map((l) => {
                const on = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative flex items-center whitespace-nowrap px-2.5 text-[15px] font-semibold sm:px-3",
                      on ? "text-ink" : "text-text-secondary hover:text-ink"
                    )}
                  >
                    <span className="sm:hidden">{l.label}</span>
                    <span className="hidden sm:inline">{l.long}</span>
                    {on && <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-primary" />}
                  </Link>
                );
              })}
            </nav>
          </div>
          <Link href="/learn" className="hidden items-center gap-1.5 text-sm font-semibold text-text-secondary hover:text-ink sm:inline-flex">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to the app
          </Link>
        </div>
      </header>
      <main className="flex-1 pb-16">{children}</main>
    </div>
  );
}
