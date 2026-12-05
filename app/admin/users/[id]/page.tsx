import { notFound } from "next/navigation";
import { adminDeleteUser, adminUpdateUser } from "@/app/actions";
import { Field, Flash, Panel, Select, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";

export default async function EditUser({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  await requireUser("admin");
  const { id } = await params;
  const u = readDb().users.find((x) => x.id === id);
  if (!u) notFound();
  return (
    <>
      <Flash search={searchParams} />
      <Panel title={`Edit @${u.username}`} sub={u.role}>
        <form action={adminUpdateUser} className="grid gap-3">
          <input type="hidden" name="id" value={u.id} />
          <Field label="Name" name="name" defaultValue={u.name} required />
          <div className="grid gap-1.5"><Label htmlFor="status">Status</Label><Select id="status" name="status" defaultValue={u.status}>{["unsubmitted", "pending", "verified", "rejected"].map((s) => <option key={s}>{s}</option>)}</Select></div>
          <Field label="University" name="university" defaultValue={u.university} />
          <Field label="Location" name="location" defaultValue={u.location} />
          <Field label="New password (leave blank to keep)" name="password" type="password" autoComplete="new-password" />
          <Button className="w-fit">Save</Button>
        </form>
        <form action={adminDeleteUser}><input type="hidden" name="id" value={u.id} /><Button variant="destructive" size="sm">Delete user and their data</Button></form>
      </Panel>
    </>
  );
}
