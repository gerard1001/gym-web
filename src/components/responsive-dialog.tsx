'use client';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { useIsDesktop } from '@/hooks/use-media-query';

/**
 * A centred dialog on desktop and a bottom sheet on phones, where the primary
 * action stays within thumb reach. Same API either way.
 */
export function ResponsiveDialog({
  trigger,
  title,
  description,
  children,
  footer,
  open,
  onOpenChange,
  wide = false,
}: {
  trigger?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  /** Buttons. Wrap the cancel button in <ResponsiveDialogClose asChild>. */
  footer?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Desktop: a wider dialog (writing articles). */
  wide?: boolean;
}) {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
        <DialogContent className={wide ? 'gap-5 p-6 sm:max-w-3xl' : 'gap-5 p-6 sm:max-w-xl'}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          {children}
          {footer ? <DialogFooter>{footer}</DialogFooter> : null}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      {trigger ? <DrawerTrigger asChild>{trigger}</DrawerTrigger> : null}
      <DrawerContent>
        <DrawerHeader className="shrink-0 text-left">
          <DrawerTitle>{title}</DrawerTitle>
          {description ? <DrawerDescription>{description}</DrawerDescription> : null}
        </DrawerHeader>
        {/* the middle scrolls, header and buttons stay put; extra room at the bottom when
            there are no buttons (and for the phone's home indicator) */}
        {children ? (
          <div
            className={
              footer
                ? 'min-h-0 flex-1 overflow-y-auto px-4'
                : 'min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))]'
            }
          >
            {children}
          </div>
        ) : null}
        {footer ? <DrawerFooter className="flex-col-reverse">{footer}</DrawerFooter> : null}
      </DrawerContent>
    </Drawer>
  );
}

/** Close button that works in both modes. */
export function ResponsiveDialogClose({ children }: { children: React.ReactNode }) {
  const isDesktop = useIsDesktop();
  return isDesktop ? (
    <DialogClose asChild>{children}</DialogClose>
  ) : (
    <DrawerClose asChild>{children}</DrawerClose>
  );
}
