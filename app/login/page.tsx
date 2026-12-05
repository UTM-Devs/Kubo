import { login } from "@/app/actions";
import { Field, Flash, Panel, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";

export default function Login({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <Flash search={searchParams} />
      <Panel title="Log in">
        <form action={login} className="grid gap-3">
          <Field label="Username" name="username" required autoComplete="username" />
          <Field label="Password" name="password" type="password" required autoComplete="current-password" />
          <Button>Log in</Button>
        </form>
      </Panel>
      {process.env.NODE_ENV !== "production" && (
        <p className="text-sm text-muted-foreground">Demo accounts: admin, acme, nimal, kavya, ashan. Password: kubo1234</p>
      )}
    </div>
  );
}
