import Link from "next/link";
import { markRead, respondInvite } from "@/app/actions";
import { Flash, Panel, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";

export default async function Notifications({ searchParams }: { searchParams: Search }) {
  const me = await requireUser();
  const db = readDb();
  const open = db.invites.filter((i) => i.studentId === me.id && i.state === "invited");
  const notes = db.notifications.filter((n) => n.userId === me.id);
  return (
    <>
      <Flash search={searchParams} />
      <Title title="Notifications" />
      {open.map((i) => {
        const list = db.lists.find((l) => l.id === i.listId);
        const company = db.users.find((u) => u.id === list?.companyId);
        return (
          <Panel key={i.id} title={`Invitation: ${list?.name}`} sub={`From ${company?.name}`}>
            <form action={respondInvite} className="flex gap-2"><input type="hidden" name="id" value={i.id} /><Button name="answer" value="accept">Accept</Button><Button name="answer" value="decline" variant="outline">Decline</Button></form>
          </Panel>
        );
      })}
      <Panel title="Activity">
        {notes.map((n) => <p key={n.id} className={n.read ? "text-muted-foreground" : "font-semibold"}><Link href={n.href} className="hover:underline">{n.text}</Link></p>)}
        {!notes.length && <p className="text-sm text-muted-foreground">Nothing yet.</p>}
        <form action={markRead}><Button variant="outline" size="sm">Mark all read</Button></form>
      </Panel>
    </>
  );
}
