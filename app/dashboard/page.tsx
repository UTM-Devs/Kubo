import Link from "next/link";
import { redirect } from "next/navigation";
import { submitVerification } from "@/app/actions";
import { Board, Field, Flash, Panel, Select, StatusBadge, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { gpa, leaderboard } from "@/lib/domain";
import { Label } from "@/components/ui/label";

export default async function Dashboard({ searchParams }: { searchParams: Search }) {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  if (user.role === "company") redirect("/company");
  const db = readDb();
  const board = leaderboard(db);
  const mine = board.find((r) => r.student.id === user.id);
  const universities = [...new Set(db.degrees.map((d) => d.university))];
  const joined = db.invites.filter((i) => i.studentId === user.id && i.state === "joined");

  return (
    <>
      <Flash search={searchParams} />
      <div className="rounded-xl bg-foreground p-6 text-background">
        <p className="text-sm opacity-70">Global rank</p>
        <p className="text-5xl font-black text-primary">{mine ? `#${mine.rank}` : "Unranked"}</p>
        <p className="text-sm">{mine ? `${mine.marks} marks from ${mine.solved} marked challenge(s), ${board.length} ranked students` : "Verify your university ID to appear on the leaderboard."}</p>
      </div>
      <div className="flex items-center gap-3"><Title title={user.name} sub={user.university || "University not set"} /><StatusBadge status={user.status} /></div>

      {(user.status === "unsubmitted" || user.status === "rejected") && (
        <Panel title="Verify your university ID" sub={user.rejectionNote ? `Admin note: ${user.rejectionNote}` : "Only you and Kubo admins can open the uploaded file."}>
          <form action={submitVerification} className="grid gap-3">
            <div className="grid gap-1.5"><Label htmlFor="university">University</Label><Select id="university" name="university" required>{universities.map((u) => <option key={u}>{u}</option>)}</Select></div>
            <Field label="Student ID number" name="studentId" required />
            <Field label="University ID (image or PDF, max 4 MB)" name="document" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required />
            <Button className="w-fit">Submit for review</Button>
          </form>
        </Panel>
      )}
      {user.status === "pending" && <Panel title="Verification pending">An admin is reviewing your ID.</Panel>}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="GPA" sub="Private to you. It never affects rank."><p className="text-3xl font-black">{gpa(user.subjects)?.toFixed(2) ?? "No grades yet"}</p><Button asChild variant="outline" size="sm"><Link href="/planner">Open planner</Link></Button></Panel>
        <Panel title="Tracking lists">
          {joined.length ? joined.map((i) => <p key={i.id}><Link className="underline" href={`/lists/${i.listId}`}>{db.lists.find((l) => l.id === i.listId)?.name}</Link></p>) : <p className="text-sm text-muted-foreground">Accept a company invitation to see a private leaderboard.</p>}
          <Button asChild variant="outline" size="sm"><Link href={`/students/${user.username}`}>View my public profile</Link></Button>
        </Panel>
      </div>
      <Panel title="Top 5"><Board rows={board.slice(0, 5)} highlight={user.id} /></Panel>
    </>
  );
}
