import { SiteFooter } from './_components/site-chrome';

/** The public website: directory, gym pages, contact. No session needed. The top bar comes from (home) / (pages). */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      {children}
      <SiteFooter />
    </div>
  );
}
