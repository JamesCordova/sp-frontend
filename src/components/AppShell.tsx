"use client";

import Link from "next/link";
import { LogOut, Square } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@/components/ui";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { me, signOut } = useAuth();

  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Square className="size-4 fill-ink text-ink" strokeWidth={0} />
            <span className="text-sm font-semibold uppercase tracking-[0.15em] text-ink">
              Safe Pickup
            </span>
          </Link>
          <div className="flex items-center gap-4">
            {me && (
              <span className="hidden text-sm text-muted sm:inline">{me.full_name}</span>
            )}
            <Button variant="ghost" onClick={() => signOut()}>
              <LogOut className="size-3.5" strokeWidth={1.75} />
              Salir
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
