import Link from "next/link";
import { notFound } from "next/navigation";
import { Panel, StatusBadge, Title } from "@/components/kit";
import { readDb } from "@/lib/db";

export default async function CompanyPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const db = readDb();
  const c = db.users.find((u) => u.username === username && u.role === "company" && u.status === "verified");
  if (!c) notFound();
  return (
    <>
      <div className="flex items-center gap-3"><Title title={c.name} sub={c.location} /><StatusBadge status={c.status} /></div>
      <p>{c.bio}</p>
      <p className="text-sm">Registration: {c.regNumber} {c.website && <a className="ml-3 underline" href={c.website} target="_blank" rel="noreferrer">Website</a>}</p>
      <Panel title="Challenges">{db.challenges.filter((x) => x.ownerId === c.id).map((x) => <p key={x.id}><Link className="underline" href={`/challenges/${x.id}`}>{x.title}</Link></p>)}</Panel>
    </>
  );
}
