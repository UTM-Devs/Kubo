import Link from "next/link";
import { addDegree, adminCreateUser, review } from "@/app/actions";
import { Field, Flash, Panel, Select, StatusBadge, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";

export default async function Admin({ searchParams }: { searchParams: Search }) {
  await requireUser("admin");
  const db = readDb();
  const pending = db.users.filter((u) => u.status === "pending");
  return (
    <>
      <Flash search={searchParams} />
      <Title title="Admin console" sub={`${db.users.length} users, ${db.challenges.length} challenges, ${db.submissions.filter((s) => s.marks === null).length} submissions to mark`} />
      <Button asChild variant="dark"><Link href="/challenges">Manage challenges</Link></Button>
      <Panel title={`Verification queue (${pending.length})`}>
        {pending.map((u) => (
          <form key={u.id} action={review} className="grid items-center gap-2 border-b pb-3 last:border-0 md:grid-cols-[1fr_1fr_auto]">
            <input type="hidden" name="id" value={u.id} />
            <div className="text-sm">
              <strong>{u.name}</strong> ({u.role})<br />
              {u.role === "student" ? `${u.university}, ${u.studentId}` : `${u.location}, ${u.regNumber}`}<br />
              {u.document ? <a className="underline" href={`/files/${u.document}`} target="_blank">Open document</a> : "No document (demo record)"}
            </div>
            <Input name="note" placeholder="Reason, if rejecting" aria-label="Rejection reason" />
            <div className="flex gap-2"><Button name="decision" value="approve" size="sm">Approve</Button><Button name="decision" value="reject" size="sm" variant="outline">Reject</Button></div>
          </form>
        ))}
        {!pending.length && <p className="text-sm text-muted-foreground">Queue is empty.</p>}
      </Panel>
      <Panel title="Users">
        <Table>
          <TableHeader><TableRow><TableHead>Username</TableHead><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{db.users.map((u) => <TableRow key={u.id}><TableCell>@{u.username}</TableCell><TableCell>{u.name}</TableCell><TableCell className="capitalize">{u.role}</TableCell><TableCell><StatusBadge status={u.status} /></TableCell><TableCell><Button asChild variant="outline" size="sm"><Link href={`/admin/users/${u.id}`}>Edit</Link></Button></TableCell></TableRow>)}</TableBody>
        </Table>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Create user">
          <form action={adminCreateUser} className="grid gap-3">
            <Select name="role" aria-label="Role"><option value="student">Student</option><option value="company">Company</option><option value="admin">Admin</option></Select>
            <Field label="Name" name="name" id="u-name" required />
            <Field label="Username" name="username" required />
            <Field label="Password" name="password" type="password" minLength={8} required autoComplete="new-password" />
            <Button className="w-fit">Create</Button>
          </form>
        </Panel>
        <Panel title="Degree catalogue">
          {db.degrees.map((d) => <p key={d.id} className="text-sm">{d.university}: {d.name} ({d.subjects.length} subjects)</p>)}
          <form action={addDegree} className="grid gap-3">
            <Field label="University" name="university" required />
            <Field label="Degree name" name="name" id="degree-name" required />
            <Textarea name="subjects" aria-label="Subjects" placeholder={"One per line: semester, code, name, credits\n1, ICT101, Programming Fundamentals, 3"} required />
            <Button className="w-fit">Add degree</Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
