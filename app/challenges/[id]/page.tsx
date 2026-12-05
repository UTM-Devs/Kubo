import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteChallenge, evaluate, saveChallenge, submitSolution } from "@/app/actions";
import { ChallengeFields, Field, Flash, Panel, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { acceptsSubmissions, canManageChallenge } from "@/lib/domain";

export default async function ChallengePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const user = await requireUser();
  const { id } = await params;
  const db = readDb();
  const c = db.challenges.find((x) => x.id === id);
  if (!c) notFound();
  const subs = db.submissions.filter((s) => s.challengeId === c.id);
  const mine = subs.find((s) => s.studentId === user.id);
  const manages = canManageChallenge(user, c);
  return (
    <>
      <Flash search={searchParams} />
      <Title title={c.title} sub={`${c.maxMarks} marks${c.deadline ? `, due ${c.deadline}` : ""}`} />
      <p className="whitespace-pre-wrap">{c.description}</p>

      {user.role === "student" && (
        <Panel title="Your submission">
          {mine && <p className="text-sm"><a className="underline" href={mine.repoUrl} target="_blank" rel="noreferrer">{mine.repoUrl}</a></p>}
          {mine && mine.marks !== null ? (
            <p><strong>{mine.marks}/{c.maxMarks}</strong> {mine.feedback}</p>
          ) : user.status !== "verified" ? (
            <p className="text-sm">Verify your university ID on the <Link className="underline" href="/dashboard">dashboard</Link> to submit.</p>
          ) : acceptsSubmissions(c) ? (
            <form action={submitSolution} className="grid gap-3">
              <input type="hidden" name="challengeId" value={c.id} />
              <Field label="GitHub repository link" name="repoUrl" type="url" placeholder="https://github.com/user/repo" required />
              <Button className="w-fit">{mine ? "Replace submission" : "Submit"}</Button>
            </form>
          ) : <p className="text-sm">This challenge is closed.</p>}
        </Panel>
      )}

      {manages && (
        <>
          <Panel title={`Submissions (${subs.length})`}>
            {subs.map((s) => {
              const student = db.users.find((u) => u.id === s.studentId);
              return (
                <form key={s.id} action={evaluate} className="grid items-center gap-2 border-b pb-3 last:border-0 md:grid-cols-[1fr_6rem_1fr_auto]">
                  <input type="hidden" name="id" value={s.id} /><input type="hidden" name="challengeId" value={c.id} />
                  <div className="text-sm">
                    <Link className="font-semibold underline" href={`/students/${student?.username}`}>{student?.name}</Link>
                    <br /><a className="break-all underline" href={s.repoUrl} target="_blank" rel="noreferrer">{s.repoUrl}</a>
                  </div>
                  <Input name="marks" type="number" min={0} max={c.maxMarks} defaultValue={s.marks ?? ""} aria-label="Marks" required />
                  <Input name="feedback" defaultValue={s.feedback} placeholder="Feedback" aria-label="Feedback" />
                  <Button size="sm">Save marks</Button>
                </form>
              );
            })}
            {!subs.length && <p className="text-sm text-muted-foreground">No submissions yet.</p>}
          </Panel>
          <Panel title="Edit challenge">
            <form action={saveChallenge} className="grid gap-3"><ChallengeFields c={c} /><Button className="w-fit">Save changes</Button></form>
            <form action={deleteChallenge}><input type="hidden" name="id" value={c.id} /><Button variant="destructive" size="sm">Delete challenge and its submissions</Button></form>
          </Panel>
        </>
      )}
    </>
  );
}
