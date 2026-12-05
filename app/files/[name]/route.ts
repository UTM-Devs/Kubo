import { readFile } from "node:fs/promises";
import path from "node:path";
import { currentUser } from "@/lib/auth";
import { UPLOAD_DIR, readDb } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const user = await currentUser();
  const { name } = await params;
  // Only names recorded in the database are served, which also blocks path traversal.
  const file = readDb().files.find((f) => f.name === name);
  const allowed = user && file && (file.kind === "cover" || user.role === "admin" || user.id === file.ownerId);
  if (!allowed) return new Response("Not found", { status: 404 });
  const body = await readFile(path.join(UPLOAD_DIR, file.name));
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": file.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" },
  });
}
