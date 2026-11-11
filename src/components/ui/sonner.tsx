'use client';

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

/** Toasts use the same status tokens as badges and alerts, so they follow the palette and theme. */
const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme = 'light' } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps['theme']}
      className="toaster group"
      position="top-center"
      richColors
      closeButton
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--success-bg': 'var(--brand-800)',
          '--success-text': '#ffffff',
          '--success-border': 'var(--brand-800)',
          '--info-bg': 'var(--popover)',
          '--info-text': 'var(--info-soft-foreground)',
          '--info-border': 'var(--border)',
          '--warning-bg': 'var(--warning-soft)',
          '--warning-text': 'var(--warning-soft-foreground)',
          '--warning-border': 'color-mix(in oklab, var(--warning) 30%, transparent)',
          '--error-bg': 'var(--destructive-soft)',
          '--error-text': 'var(--destructive-soft-foreground)',
          '--error-border': 'color-mix(in oklab, var(--destructive) 30%, transparent)',
          '--border-radius': 'var(--radius-xl)',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'cn-toast font-sans shadow-lg',
          title: 'font-bold',
          description: 'opacity-90',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
