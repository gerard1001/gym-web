import { SiteFooter } from '../_components/site-chrome';
import { SiteHeader } from '../_components/site-header';

export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
