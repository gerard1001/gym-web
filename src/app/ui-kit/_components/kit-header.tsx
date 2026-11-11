'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useSyncExternalStore } from 'react';

import { Logo } from '@/components/brand/logo';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

import { PALETTES, type PaletteId } from '../_lib/palettes';
import { restorePalette, setPalette, usePalette } from '../_lib/use-palette';

const NAV = [
  { href: '/ui-kit', label: 'Foundations' },
  { href: '/ui-kit/components', label: 'Components' },
] as const;

const useMounted = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

export function KitHeader() {
  const pathname = usePathname();

  useEffect(() => {
    restorePalette();
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="Home">
          <Logo className="[&>span:first-child]:size-8" />
          <Badge variant="outline" className="hidden sm:inline-flex">
            UI kit
          </Badge>
        </Link>

        <nav className="order-last flex w-full gap-1 sm:order-none sm:w-auto" aria-label="UI kit">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                  active && 'bg-card text-foreground shadow-xs ring-1 ring-border',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <PaletteSwitcher />
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}

function PaletteSwitcher() {
  const palette = usePalette();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={palette}
      onValueChange={(v) => v && setPalette(v as PaletteId)}
      aria-label="Colour palette"
    >
      {PALETTES.map((p) => (
        <Tooltip key={p.id}>
          <TooltipTrigger asChild>
            <ToggleGroupItem value={p.id} aria-label={p.name} className="gap-1.5 px-2">
              <span className="flex -space-x-1" aria-hidden>
                <span
                  className="size-3.5 rounded-full ring-2 ring-card"
                  style={{ background: p.preview.brand }}
                />
                <span
                  className="size-3.5 rounded-full ring-2 ring-card"
                  style={{ background: p.preview.pop }}
                />
              </span>
            </ToggleGroupItem>
          </TooltipTrigger>
          <TooltipContent>
            {p.name} · {p.tag}
          </TooltipContent>
        </Tooltip>
      ))}
    </ToggleGroup>
  );
}

function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={mounted ? theme : undefined}
      onValueChange={(v) => v && setTheme(v)}
      aria-label="Theme"
    >
      <ToggleGroupItem value="light" aria-label="Light">
        <Sun />
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" aria-label="Dark">
        <Moon />
      </ToggleGroupItem>
      <ToggleGroupItem value="system" aria-label="System">
        <Monitor />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
