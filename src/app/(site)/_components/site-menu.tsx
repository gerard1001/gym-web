'use client';

import { ChevronRight, Menu, X } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';

import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

export type SiteMenuItem = { href: Route; label: string; hint: string };

/**
 * Phones: the top bar keeps only the logo, Sign in and this button; the menu opens over the
 * whole screen with big rows (one-line hint each), Sign in (Dashboard when signed in) and List
 * your gym at the bottom.
 */
export function SiteMenu({
  items,
  account,
  labels,
  className,
}: {
  items: SiteMenuItem[];
  account: Pick<SiteMenuItem, 'href' | 'label'>;
  labels: { open: string; close: string; title: string; hint: string; listGym: string };
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className={className} aria-label={labels.open}>
          <Menu className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        className="gap-0 overflow-y-auto bg-brand-950 text-white data-[side=top]:h-dvh"
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <Link href="/" onClick={close}>
            <Logo variant="inverse" />
          </Link>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white">
              <X className="size-6" />
              <span className="sr-only">{labels.close}</span>
            </Button>
          </SheetClose>
        </div>
        <SheetTitle className="sr-only">{labels.title}</SheetTitle>
        <SheetDescription className="sr-only">{labels.hint}</SheetDescription>
        <nav aria-label={labels.title} className="flex flex-col px-2 pt-4">
          {items.map((i, n) => (
            <Link
              key={i.href}
              href={i.href}
              onClick={close}
              style={{ animationDelay: `${n * 50}ms` }}
              className="flex items-center gap-3 rounded-2xl px-3 py-4 hover:bg-white/8 motion-safe:animate-rise"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-h2 font-extrabold">{i.label}</span>
                <span className="block text-body text-white/65">{i.hint}</span>
              </span>
              <ChevronRight className="size-5 text-pop-400" aria-hidden />
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid grid-cols-2 gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <Link href={account.href} onClick={close}>
              {account.label}
            </Link>
          </Button>
          <Button asChild size="lg" variant="pop" className="h-12">
            <Link href="/register" onClick={close}>
              {labels.listGym}
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
