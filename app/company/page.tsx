import Link from "next/link";
import { createList, saveProfile, submitVerification } from "@/app/actions";
import { Field, Flash, Panel, Select, StatusBadge, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";

const LOCATIONS = ["Colombo", "Kandy", "Galle", "Jaffna", "Kurunegala", "Badulla", "Remote"];

function Location({ value }: { value: string }) {
  return <div className="grid gap-1.5"><Label htmlFor="location">Location</Label><Select id="location" name="location" defaultValue={value || LOCATIONS[0]}>{LOCATIONS.map((l) => <option key={l}>{l}</option>)}</Select></div>;
}

export default async function Company({ searchParams }: { searchParams: Search }) {
  const me = await requireUser("company");
  const db = readDb();
  const lists = db.lists.filter((l) => l.companyId === me.id);
  return (
    <>
      <Flash search={searchParams} />
      <div className="flex items-center gap-3"><Title title={me.name} sub="Company dashboard" /><StatusBadge status={me.status} /></div>
      {(me.status === "unsubmitted" || me.status === "rejected") && (
        <Panel title="Verify your company" sub={me.rejectionNote ? `Admin note: ${me.rejectionNote}` : undefined}>
          <form action={submitVerification} className="grid gap-3">
            <Field label="Business registration number" name="regNumber" required />
            <Location value={me.location} />
            <Field label="Registration certificate (image or PDF)" name="document" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required />
            <Button className="w-fit">Submit for review</Button>
          </form>
        </Panel>
      )}
      {me.status === "pending" && <Panel title="Verification pending">An admin is reviewing your registration.</Panel>}
      <div className="flex gap-2">
        <Button asChild variant="dark"><Link href="/challenges">Challenges and submissions</Link></Button>
        <Button asChild variant="outline"><Link href="/leaderboard">Browse talent</Link></Button>
        <Button asChild variant="outline"><Link href={`/companies/${me.username}`}>Public page</Link></Button>
      </div>
      {me.status === "verified" && (
        <Panel title="Tracking Lists" sub="Invite students from their profile pages.">
          {lists.map((l) => <p key={l.id}><Link className="font-semibold underline" href={`/lists/${l.id}`}>{l.name}</Link> <span className="text-sm text-muted-foreground">{db.invites.filter((i) => i.listId === l.id && i.state === "joined").length} joined</span></p>)}
          <form action={createList} className="flex gap-2"><input className="w-full rounded-md border px-3 text-sm" name="name" placeholder="New list name" aria-label="New list name" required /><Button>Create</Button></form>
        </Panel>
      )}
      <Panel title="Company page">
        <form action={saveProfile} className="grid gap-3">
          <Textarea name="bio" aria-label="About the company" defaultValue={me.bio} maxLength={600} />
          <Location value={me.location} />
          <Field label="Website" name="website" type="url" defaultValue={me.website} />
          <Button className="w-fit">Save</Button>
        </form>
      </Panel>
    </>
  );
}
