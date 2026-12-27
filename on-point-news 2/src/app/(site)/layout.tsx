import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Ticker } from "@/components/layout/Ticker";
import { getStories } from "@/lib/data";

export const revalidate = 60;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const breaking = await getStories("breaking", 5);
  return (
    <>
      <Header />
      <Ticker items={breaking.map((s) => s.headline)} />
      <main className="mx-auto max-w-7xl px-4">{children}</main>
      <Footer />
    </>
  );
}
