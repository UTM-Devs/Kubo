import Link from "next/link";
import { notFound } from "next/navigation";
import { invite } from "@/app/actions";
import { Flash, Panel, Select, StatusBadge, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { leaderboard } from "@/lib/domain";

export default async function Student({ params, searchParams }: { params: Promise<{ username: string }>; searchParams: Search }) {
  const viewer = await requireUser();
  const { username } = await params;
  const db = readDb();
  const s = db.users.find((u) => u.username === username && u.role === "student");
  if (!s || (s.status !== "verified" && viewer.role !== "admin" && viewer.id !== s.id)) notFound();
  const row = leaderboard(db).find((r) => r.student.id === s.id);
  const lists = db.lists.filter((l) => l.companyId === viewer.id);
  return (
    <>
      <Flash search={searchParams} />
      <div className="flex items-center gap-3"><Title title={s.name} sub={`@${s.username}, ${s.university}`} /><StatusBadge status={s.status} /></div>
      <p className="text-xl font-black">{row ? `Rank #${row.rank}, ${row.marks} marks` : "Unranked"}</p>
      {s.bio && <p>{s.bio}</p>}

      {viewer.role === "company" && viewer.status === "verified" && (
        <Panel title="Invite to a Tracking List">
          {lists.length ? (
            <form action={invite} className="flex gap-2"><input type="hidden" name="username" value={s.username} /><Select name="listId" aria-label="Tracking list">{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select><Button>Invite</Button></form>
          ) : <p className="text-sm"><Link className="underline" href="/company">Create a list first.</Link></p>}
        </Panel>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {s.projects.map((p) => (
          <Panel key={p.id} title={p.title}>
            {p.cover && <img src={`/files/${p.cover}`} alt={`${p.title} cover`} className="aspect-video w-full rounded-md object-cover" />}
            <p className="text-sm">{p.description}</p>
            <div className="flex gap-3 text-sm underline">{p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer">Code</a>}{p.webUrl && <a href={p.webUrl} target="_blank" rel="noreferrer">Live</a>}</div>
          </Panel>
        ))}
      </div>
      <Panel title="Certificates">
        {s.certificates.length ? s.certificates.map((c) => <p key={c.id}>{c.title}, {c.issuer} {c.url && <a className="underline" href={c.url} target="_blank" rel="noreferrer">verify</a>}</p>) : <p className="text-sm text-muted-foreground">None added.</p>}
      </Panel>
    </>
  );
}
