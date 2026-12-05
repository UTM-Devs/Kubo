import Link from "next/link";
import { saveChallenge } from "@/app/actions";
import { ChallengeFields, Flash, Panel, Title, type Search } from "@/components/kit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { acceptsSubmissions } from "@/lib/domain";

export default async function Challenges({ searchParams }: { searchParams: Search }) {
  const user = await requireUser();
  const db = readDb();
  const canPost = user.role === "admin" || (user.role === "company" && user.status === "verified");
  return (
    <>
      <Flash search={searchParams} />
      <Title title="Challenges hub" sub="Submit a GitHub repository. Marks feed the Global Leaderboard." />
      <div className="grid gap-4 md:grid-cols-2">
        {db.challenges.map((c) => {
          const mine = db.submissions.find((s) => s.challengeId === c.id && s.studentId === user.id);
          const waiting = db.submissions.filter((s) => s.challengeId === c.id && s.marks === null).length;
          const owner = db.users.find((u) => u.id === c.ownerId);
          const manages = user.role === "admin" || c.ownerId === user.id;
          return (
            <Panel key={c.id} title={c.title} sub={`By ${owner?.name ?? "Kubo"}, ${c.maxMarks} marks${c.deadline ? `, due ${c.deadline}` : ""}`}>
              <div className="flex gap-2">
                <Badge variant={acceptsSubmissions(c) ? "default" : "secondary"}>{acceptsSubmissions(c) ? "open" : "closed"}</Badge>
                {mine && <Badge variant="outline">{mine.marks === null ? "submitted" : `${mine.marks}/${c.maxMarks}`}</Badge>}
                {manages && waiting > 0 && <Badge variant="outline">{waiting} to mark</Badge>}
              </div>
              <Button asChild variant="dark" size="sm"><Link href={`/challenges/${c.id}`}>Open</Link></Button>
            </Panel>
          );
        })}
      </div>
      {canPost && <Panel title="Post a challenge"><form action={saveChallenge} className="grid gap-3"><ChallengeFields /><Button className="w-fit">Publish</Button></form></Panel>}
    </>
  );
}
