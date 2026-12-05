import * as React from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Ranked } from "@/lib/domain";
import type { Challenge, Status } from "@/lib/types";
import { Textarea } from "@/components/ui/textarea";

export type Search = Promise<{ ok?: string; error?: string }>;

export async function Flash({ search }: { search: Search }) {
  const { ok, error } = await search;
  if (!ok && !error) return null;
  return (
    <p role="status" className={cn("rounded-md border p-3 text-sm font-medium", error ? "border-destructive text-destructive" : "bg-primary/30")}>
      {error ?? ok}
    </p>
  );
}

export function Title({ title, sub }: { title: string; sub?: string }) {
  return <div><h1 className="text-3xl font-black tracking-tight">{title}</h1>{sub && <p className="text-muted-foreground">{sub}</p>}</div>;
}

export function Panel({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle>{sub && <CardDescription>{sub}</CardDescription>}</CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}

export function Field({ label, name, ...props }: React.ComponentProps<"input"> & { label: string; name: string }) {
  return <div className="grid gap-1.5"><Label htmlFor={props.id ?? name}>{label}</Label><Input id={props.id ?? name} name={name} {...props} /></div>;
}

export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn("h-9 w-full rounded-md border bg-background px-2 text-sm", className)} {...props} />;
}

export function StatusBadge({ status }: { status: Status }) {
  const variant = status === "verified" ? "default" : status === "rejected" ? "destructive" : "secondary";
  return <Badge variant={variant}>{status === "unsubmitted" ? "not verified" : status}</Badge>;
}

export function Board({ rows, highlight }: { rows: Ranked[]; highlight?: string }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No ranked students yet.</p>;
  return (
    <Table>
      <TableHeader><TableRow><TableHead>Rank</TableHead><TableHead>Student</TableHead><TableHead>Challenges marked</TableHead><TableHead>Marks</TableHead></TableRow></TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.student.id} className={r.student.id === highlight ? "bg-primary/30" : ""}>
            <TableCell className="font-black">#{r.rank}</TableCell>
            <TableCell><Link className="font-medium underline-offset-4 hover:underline" href={`/students/${r.student.username}`}>{r.student.name}</Link> <span className="text-muted-foreground">@{r.student.username}</span></TableCell>
            <TableCell>{r.solved}</TableCell>
            <TableCell className="font-semibold">{r.marks}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function ChallengeFields({ c }: { c?: Challenge }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label="Title" name="title" defaultValue={c?.title} required />
      <div className="grid gap-1.5"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" defaultValue={c?.description} required /></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Maximum marks" name="maxMarks" type="number" min={1} max={100} defaultValue={c?.maxMarks ?? 100} required />
        <Field label="Deadline (optional)" name="deadline" type="date" defaultValue={c?.deadline} />
        <div className="grid gap-1.5"><Label htmlFor="open">Accepting submissions</Label><Select id="open" name="open" defaultValue={c && !c.open ? "no" : "yes"}><option value="yes">Yes</option><option value="no">No</option></Select></div>
      </div>
    </>
  );
}
