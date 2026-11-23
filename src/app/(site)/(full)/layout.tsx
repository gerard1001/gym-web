import { SiteHeader } from '../_components/site-header';

/** Full-screen pages (the map): the top bar, then the page fills the rest; no footer. */
export default function FullLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
    </>
  );
}
