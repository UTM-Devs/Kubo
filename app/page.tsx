import Link from "next/link";
import { Panel } from "@/components/kit";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <>
      <section className="space-y-5 py-10">
        <h1 className="max-w-2xl text-5xl font-black leading-tight">Where Students become <span className="bg-primary px-2">Professionals</span></h1>
        <p className="max-w-xl text-lg text-muted-foreground">A verified, skill-first platform connecting Sri Lankan IT undergraduates with industry.</p>
        <div className="flex gap-3">
          <Button asChild size="lg"><Link href="/register">Get started</Link></Button>
          <Button asChild size="lg" variant="dark"><Link href="/leaderboard">View leaderboard</Link></Button>
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-3">
        <Panel title="Students">Verify your university ID, solve real challenges and get ranked on what you can build.</Panel>
        <Panel title="Companies">Post challenges, mark submissions and invite promising students into private Tracking Lists.</Panel>
        <Panel title="Skill, not pedigree">The leaderboard counts challenge marks only. Grades and university never affect rank.</Panel>
      </div>
    </>
  );
}
