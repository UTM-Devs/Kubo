import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "./actions";
import { Button } from "@/components/ui/button";
import { currentUser } from "@/lib/auth";
import { readDb } from "@/lib/db";

export const metadata: Metadata = { title: "Kubo", description: "Where Students become Professionals" };
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const unread = user ? readDb().notifications.filter((n) => n.userId === user.id && !n.read).length : 0;
  const links: [string, string][] = !user ? [["/leaderboard", "Leaderboard"]] : [
    ["/dashboard", "Dashboard"],
    ...(user.role === "student" ? ([["/planner", "Planner"], ["/portfolio", "Portfolio"]] as [string, string][]) : []),
    ["/challenges", "Challenges"],
    ["/leaderboard", "Leaderboard"],
    ["/notifications", unread ? `Notifications (${unread})` : "Notifications"],
  ];
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="border-b-2 border-b-foreground">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 p-3">
            <Link href="/" className="mr-3 rounded bg-primary px-2 text-xl font-black">KUBO</Link>
            {links.map(([href, label]) => <Button key={href} asChild variant="ghost" size="sm"><Link href={href}>{label}</Link></Button>)}
            <div className="ml-auto flex gap-2">
              {user ? (
                <form action={logout}><Button variant="outline" size="sm">Log out @{user.username}</Button></form>
              ) : (
                <><Button asChild variant="outline" size="sm"><Link href="/login">Log in</Link></Button><Button asChild size="sm"><Link href="/register">Register</Link></Button></>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl space-y-6 p-4 py-8">{children}</main>
      </body>
    </html>
  );
}
