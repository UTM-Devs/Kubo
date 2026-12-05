import { notFound } from "next/navigation";
import { Board, Panel, Title } from "@/components/kit";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { leaderboard } from "@/lib/domain";

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const db = readDb();
  const list = db.lists.find((l) => l.id === id);
  if (!list) notFound();
  const invites = db.invites.filter((i) => i.listId === list.id);
  const joined = invites.filter((i) => i.state === "joined").map((i) => i.studentId);
  const owner = me.id === list.companyId;
  if (!owner && me.role !== "admin" && !joined.includes(me.id)) notFound();
  return (
    <>
      <Title title={list.name} sub={`Private list by ${db.users.find((u) => u.id === list.companyId)?.name}`} />
      <Panel title="Private leaderboard"><Board rows={leaderboard(db, joined)} highlight={me.id} /></Panel>
      {owner && (
        <Panel title="Invitations">
          {invites.map((i) => <p key={i.id}>{db.users.find((u) => u.id === i.studentId)?.name}: <span className="capitalize">{i.state}</span></p>)}
          {!invites.length && <p className="text-sm text-muted-foreground">No invitations sent.</p>}
        </Panel>
      )}
    </>
  );
}
