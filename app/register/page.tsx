import { register } from "@/app/actions";
import { Field, Flash, Panel, Select, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function Register({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <Flash search={searchParams} />
      <Panel title="Create an account" sub="You verify your identity after signing up.">
        <form action={register} className="grid gap-3">
          <div className="grid gap-1.5"><Label htmlFor="role">I am a</Label><Select id="role" name="role"><option value="student">Student</option><option value="company">Company</option></Select></div>
          <Field label="Full name or company name" name="name" required />
          <Field label="Unique username" name="username" required pattern="[A-Za-z0-9_]{3,20}" />
          <Field label="Password (8+ characters)" name="password" type="password" required minLength={8} autoComplete="new-password" />
          <Button>Register</Button>
        </form>
      </Panel>
    </div>
  );
}
