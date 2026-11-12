import { SiteHeader } from '../_components/site-header';

/** Home: dark top bar, continuing into the hero. */
export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader tone="dark" />
      <main className="flex-1">{children}</main>
    </>
  );
}
