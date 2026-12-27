import { Logo } from "@/components/layout/Logo";
import { SectionHeading } from "@/components/news/SectionHeading";
import { StoryCard } from "@/components/news/StoryCard";
import { BreakingLabel } from "@/components/ui/BreakingLabel";
import { Button } from "@/components/ui/Button";

export default function StyleGuide() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-4">
      <h1><Logo /></h1>
      <div className="bg-navy p-4"><Logo inverse /></div>
      <SectionHeading title="Components" />
      <BreakingLabel />
      <StoryCard category="Sample category" headline="Placeholder headline for layout testing only" byline="Sample author, sample date" />
      <div className="flex gap-3"><Button>Primary sample</Button><Button variant="secondary">Secondary sample</Button></div>
    </main>
  );
}
