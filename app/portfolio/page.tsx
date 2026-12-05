import { addCertificate, addProject, removePortfolioItem, saveProfile } from "@/app/actions";
import { Field, Flash, Panel, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { requireUser } from "@/lib/auth";

export default async function Portfolio({ searchParams }: { searchParams: Search }) {
  const user = await requireUser("student");
  const items = [
    ...user.projects.map((p) => ({ id: p.id, text: `Project: ${p.title}` })),
    ...user.certificates.map((c) => ({ id: c.id, text: `Certificate: ${c.title} (${c.issuer})` })),
  ];
  return (
    <>
      <Flash search={searchParams} />
      <Title title="Career profile" sub="Companies see your bio, projects and certificates. Grades stay private." />
      <Panel title="About you">
        <form action={saveProfile} className="grid gap-3"><Textarea name="bio" aria-label="Bio" maxLength={600} defaultValue={user.bio} /><Button className="w-fit">Save</Button></form>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Add project">
          <form action={addProject} className="grid gap-3">
            <Field label="Title" name="title" required />
            <Textarea name="description" aria-label="Description" placeholder="What did you build?" maxLength={600} />
            <Field label="GitHub link" name="repoUrl" type="url" />
            <Field label="Web link" name="webUrl" type="url" />
            <Field label="Cover image" name="cover" type="file" accept="image/png,image/jpeg,image/webp" />
            <Button className="w-fit">Add project</Button>
          </form>
        </Panel>
        <Panel title="Add certificate">
          <form action={addCertificate} className="grid gap-3">
            <Field label="Title" name="title" id="cert-title" required />
            <Field label="Issuer" name="issuer" required />
            <Field label="Credential link" name="url" type="url" />
            <Button className="w-fit">Add certificate</Button>
          </form>
        </Panel>
      </div>
      <Panel title="Your items">
        {items.length === 0 && <p className="text-sm text-muted-foreground">Nothing added yet.</p>}
        {items.map((i) => (
          <form key={i.id} action={removePortfolioItem} className="flex items-center justify-between gap-2"><input type="hidden" name="id" value={i.id} /><span>{i.text}</span><Button variant="outline" size="sm">Remove</Button></form>
        ))}
      </Panel>
    </>
  );
}
