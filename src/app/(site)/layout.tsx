import { SiteFooter, SiteHeader } from './_components/site-chrome';

/** The public website: directory, gym pages, contact. No session needed. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
