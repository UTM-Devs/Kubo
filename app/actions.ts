"use server";

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { UPLOAD_DIR, mutate, newId, notify, readDb } from "@/lib/db";
import { GRADE_POINTS, acceptsSubmissions, canManageChallenge, isGitHubRepo, isWebUrl, parseSubjects, removeUser, validMarks } from "@/lib/domain";
import { checkPassword, hashPassword } from "@/lib/password";
import { blankUser } from "@/lib/seed";
import type { Database, Role, StoredFile, User } from "@/lib/types";

class Fail extends Error {}

const str = (f: FormData, key: string, max = 2000) => String(f.get(key) ?? "").trim().slice(0, max);
function need(f: FormData, key: string, label: string) {
  const v = str(f, key);
  if (!v) throw new Fail(`${label} is required.`);
  return v;
}
function optionalUrl(f: FormData, key: string) {
  const v = str(f, key);
  if (v && !isWebUrl(v)) throw new Fail("Links must start with http:// or https://");
  return v;
}
function find<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((i) => i.id === id);
  if (!item) throw new Fail("That record no longer exists.");
  return item;
}

/** Runs a mutation, then returns to `to` with either a success or an error message. */
async function run(to: string, ok: string, fn: () => void | Promise<void>): Promise<never> {
  let query = `ok=${encodeURIComponent(ok)}`;
  try {
    await fn();
  } catch (e) {
    if (!(e instanceof Fail)) throw e;
    query = `error=${encodeURIComponent(e.message)}`;
  }
  revalidatePath("/", "layout");
  redirect(`${to}?${query}`);
}

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" };

async function upload(f: FormData, key: string, ownerId: string, kind: StoredFile["kind"]): Promise<StoredFile | null> {
  const file = f.get(key);
  if (!(file instanceof File) || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext || (kind === "cover" && ext === "pdf")) throw new Fail(kind === "cover" ? "Cover must be PNG, JPG or WEBP." : "Document must be PNG, JPG, WEBP or PDF.");
  if (file.size > 4 * 1024 * 1024) throw new Fail("Files must be 4 MB or smaller.");
  const name = `${newId()}.${ext}`;
  mkdirSync(UPLOAD_DIR, { recursive: true });
  writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return { name, ownerId, kind, mime: file.type };
}

function createUser(db: Database, f: FormData, role: Role): User {
  const username = need(f, "username", "Username").toLowerCase();
  const password = String(f.get("password") ?? "");
  if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Fail("Username: 3-20 letters, numbers or underscores.");
  if (db.users.some((u) => u.username === username)) throw new Fail("That username is taken.");
  if (password.length < 8) throw new Fail("Password needs at least 8 characters.");
  const user = blankUser(newId(), username, role, need(f, "name", "Name"), hashPassword(password));
  db.users.push(user);
  return user;
}

/* ---------- auth ---------- */

export async function register(f: FormData) {
  let id = "";
  try {
    const role = str(f, "role") === "company" ? "company" : "student";
    id = mutate((db) => createUser(db, f, role).id);
  } catch (e) {
    if (!(e instanceof Fail)) throw e;
    redirect(`/register?error=${encodeURIComponent(e.message)}`);
  }
  await startSession(id);
  redirect("/dashboard");
}

export async function login(f: FormData) {
  const user = readDb().users.find((u) => u.username === str(f, "username").toLowerCase());
  if (!user || !checkPassword(String(f.get("password") ?? ""), user.passwordHash)) {
    redirect("/login?error=Wrong+username+or+password.");
  }
  await startSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await endSession();
  redirect("/");
}

/* ---------- verification and profiles ---------- */

export async function submitVerification(f: FormData) {
  const me = await requireUser("student", "company");
  const to = me.role === "student" ? "/dashboard" : "/company";
  await run(to, "Sent for admin review.", async () => {
    const doc = await upload(f, "document", me.id, "document");
    mutate((db) => {
      const u = find(db.users, me.id);
      if (u.status === "verified" || u.status === "pending") throw new Fail("Verification is already submitted.");
      if (u.role === "student") {
        u.university = need(f, "university", "University");
        u.studentId = need(f, "studentId", "Student ID");
        if (!doc) throw new Fail("Upload your university ID.");
      } else {
        u.regNumber = need(f, "regNumber", "Registration number");
        u.location = need(f, "location", "Location");
        if (!doc) throw new Fail("Upload your registration certificate.");
      }
      db.files.push(doc);
      u.document = doc.name;
      u.status = "pending";
      u.rejectionNote = "";
      db.users.filter((a) => a.role === "admin").forEach((a) => notify(db, a.id, `${u.name} requested verification.`, "/admin"));
    });
  });
}

export async function saveProfile(f: FormData) {
  const me = await requireUser("student", "company");
  const to = me.role === "student" ? "/portfolio" : "/company";
  await run(to, "Profile saved.", () => mutate((db) => {
    const u = find(db.users, me.id);
    u.bio = str(f, "bio", 600);
    if (u.role === "company") {
      u.location = need(f, "location", "Location");
      u.website = optionalUrl(f, "website");
    }
  }));
}

/* ---------- planner ---------- */

export async function chooseDegree(f: FormData) {
  const me = await requireUser("student");
  await run("/planner", "Semester plan loaded.", () => mutate((db) => {
    const u = find(db.users, me.id);
    const degree = find(db.degrees, str(f, "degreeId"));
    if (u.university && degree.university !== u.university) throw new Fail("Pick a degree from your own university.");
    if (u.degreeId === degree.id) throw new Fail("That plan is already loaded.");
    u.degreeId = degree.id;
    u.subjects = degree.subjects.map((s) => ({ ...s, id: newId(), grade: "" }));
  }));
}

export async function saveSubjects(f: FormData) {
  const me = await requireUser("student");
  await run("/planner", "Plan and grades saved.", () => mutate((db) => {
    const u = find(db.users, me.id);
    u.currentSemester = Math.min(8, Math.max(1, Number(str(f, "currentSemester")) || 1));
    for (const s of u.subjects) {
      if (!f.has(`name:${s.id}`)) continue;
      const credits = Number(str(f, `credits:${s.id}`));
      if (!(credits > 0 && credits <= 12)) throw new Fail("Credits must be between 1 and 12.");
      const grade = str(f, `grade:${s.id}`);
      s.name = need(f, `name:${s.id}`, "Subject name");
      s.credits = credits;
      s.grade = grade in GRADE_POINTS ? grade : "";
    }
  }));
}

export async function addSubject(f: FormData) {
  const me = await requireUser("student");
  await run("/planner", "Subject added.", () => mutate((db) => {
    const parsed = parseSubjects(["semester", "code", "name", "credits"].map((k) => str(f, k, 100).replaceAll(",", " ")).join(","));
    if (!parsed) throw new Fail("Fill in semester (1-8), code, name and credits.");
    find(db.users, me.id).subjects.push({ ...parsed[0], id: newId(), grade: "" });
  }));
}

export async function removeSubject(f: FormData) {
  const me = await requireUser("student");
  await run("/planner", "Subject removed.", () => mutate((db) => {
    const u = find(db.users, me.id);
    u.subjects = u.subjects.filter((s) => s.id !== str(f, "id"));
  }));
}

/* ---------- portfolio ---------- */

export async function addProject(f: FormData) {
  const me = await requireUser("student");
  await run("/portfolio", "Project added.", async () => {
    const title = need(f, "title", "Title");
    const repoUrl = optionalUrl(f, "repoUrl");
    const webUrl = optionalUrl(f, "webUrl");
    const cover = await upload(f, "cover", me.id, "cover");
    mutate((db) => {
      if (cover) db.files.push(cover);
      find(db.users, me.id).projects.push({ id: newId(), title, repoUrl, webUrl, description: str(f, "description", 600), cover: cover?.name ?? "" });
    });
  });
}

export async function addCertificate(f: FormData) {
  const me = await requireUser("student");
  await run("/portfolio", "Certificate added.", () => mutate((db) => {
    find(db.users, me.id).certificates.push({ id: newId(), title: need(f, "title", "Title"), issuer: need(f, "issuer", "Issuer"), url: optionalUrl(f, "url") });
  }));
}

export async function removePortfolioItem(f: FormData) {
  const me = await requireUser("student");
  await run("/portfolio", "Removed.", () => mutate((db) => {
    const u = find(db.users, me.id);
    const id = str(f, "id");
    u.projects = u.projects.filter((p) => p.id !== id);
    u.certificates = u.certificates.filter((c) => c.id !== id);
  }));
}

/* ---------- challenges ---------- */

export async function saveChallenge(f: FormData) {
  const me = await requireUser("admin", "company");
  const id = str(f, "id");
  await run(id ? `/challenges/${encodeURIComponent(id)}` : "/challenges", "Challenge saved.", () => mutate((db) => {
    if (me.role === "company" && me.status !== "verified") throw new Fail("Only verified companies can post challenges.");
    const maxMarks = Number(str(f, "maxMarks"));
    if (!(Number.isInteger(maxMarks) && maxMarks >= 1 && maxMarks <= 100)) throw new Fail("Maximum marks must be 1-100.");
    const fields = { title: need(f, "title", "Title"), description: need(f, "description", "Description"), maxMarks, deadline: str(f, "deadline", 10), open: str(f, "open") !== "no" };
    if (!id) {
      db.challenges.unshift({ id: newId(), ownerId: me.id, ...fields });
      return;
    }
    const c = find(db.challenges, id);
    if (!canManageChallenge(me, c)) throw new Fail("You cannot edit this challenge.");
    if (db.submissions.some((s) => s.challengeId === id && (s.marks ?? 0) > maxMarks)) throw new Fail("Some awarded marks exceed that maximum.");
    Object.assign(c, fields);
  }));
}

export async function deleteChallenge(f: FormData) {
  const me = await requireUser("admin", "company");
  await run("/challenges", "Challenge deleted.", () => mutate((db) => {
    const c = find(db.challenges, str(f, "id"));
    if (!canManageChallenge(me, c)) throw new Fail("You cannot delete this challenge.");
    db.challenges = db.challenges.filter((x) => x.id !== c.id);
    db.submissions = db.submissions.filter((s) => s.challengeId !== c.id);
  }));
}

export async function submitSolution(f: FormData) {
  const me = await requireUser("student");
  const challengeId = str(f, "challengeId");
  await run(`/challenges/${encodeURIComponent(challengeId)}`, "Solution submitted.", () => mutate((db) => {
    if (me.status !== "verified") throw new Fail("Verify your university ID before submitting.");
    const c = find(db.challenges, challengeId);
    if (!acceptsSubmissions(c)) throw new Fail("This challenge is closed.");
    const repoUrl = str(f, "repoUrl");
    if (!isGitHubRepo(repoUrl)) throw new Fail("Enter a repository link like https://github.com/user/repo");
    const existing = db.submissions.find((s) => s.challengeId === c.id && s.studentId === me.id);
    if (existing && existing.marks !== null) throw new Fail("Your submission has already been marked.");
    const submittedAt = new Date().toISOString();
    if (existing) Object.assign(existing, { repoUrl, submittedAt });
    else db.submissions.push({ id: newId(), challengeId: c.id, studentId: me.id, repoUrl, submittedAt, marks: null, feedback: "" });
    notify(db, c.ownerId, `${me.name} submitted to "${c.title}".`, `/challenges/${c.id}`);
  }));
}

export async function evaluate(f: FormData) {
  const me = await requireUser("admin", "company");
  const challengeId = str(f, "challengeId");
  await run(`/challenges/${encodeURIComponent(challengeId)}`, "Marks saved.", () => mutate((db) => {
    const s = find(db.submissions, str(f, "id"));
    const c = find(db.challenges, s.challengeId);
    if (!canManageChallenge(me, c)) throw new Fail("You cannot mark this challenge.");
    const raw = need(f, "marks", "Marks");
    if (!validMarks(Number(raw), c.maxMarks)) throw new Fail(`Marks must be a whole number from 0 to ${c.maxMarks}.`);
    s.marks = Number(raw);
    s.feedback = str(f, "feedback", 600);
    notify(db, s.studentId, `"${c.title}" was marked: ${s.marks}/${c.maxMarks}.`, `/challenges/${c.id}`);
  }));
}

/* ---------- tracking lists ---------- */

export async function createList(f: FormData) {
  const me = await requireUser("company");
  await run("/company", "Tracking list created.", () => mutate((db) => {
    if (me.status !== "verified") throw new Fail("Only verified companies can create lists.");
    db.lists.push({ id: newId(), companyId: me.id, name: need(f, "name", "List name") });
  }));
}

export async function invite(f: FormData) {
  const me = await requireUser("company");
  const username = str(f, "username", 20);
  await run(`/students/${encodeURIComponent(username)}`, "Invitation sent.", () => mutate((db) => {
    if (me.status !== "verified") throw new Fail("Only verified companies can invite.");
    const list = find(db.lists, str(f, "listId"));
    if (list.companyId !== me.id) throw new Fail("That list is not yours.");
    const s = db.users.find((u) => u.username === username && u.role === "student" && u.status === "verified");
    if (!s) throw new Fail("Student not found.");
    if (db.invites.some((i) => i.listId === list.id && i.studentId === s.id)) throw new Fail("Already invited to that list.");
    db.invites.push({ id: newId(), listId: list.id, studentId: s.id, state: "invited" });
    notify(db, s.id, `${me.name} invited you to "${list.name}".`, "/notifications");
  }));
}

export async function respondInvite(f: FormData) {
  const me = await requireUser("student");
  const accept = str(f, "answer") === "accept";
  await run("/notifications", accept ? "You joined the list." : "Invitation declined.", () => mutate((db) => {
    const i = find(db.invites, str(f, "id"));
    if (i.studentId !== me.id || i.state !== "invited") throw new Fail("This invitation is not open.");
    i.state = accept ? "joined" : "declined";
    const list = find(db.lists, i.listId);
    notify(db, list.companyId, `${me.name} ${accept ? "joined" : "declined"} "${list.name}".`, `/lists/${list.id}`);
  }));
}

export async function markRead() {
  const me = await requireUser();
  await run("/notifications", "All marked as read.", () => mutate((db) => {
    db.notifications.filter((n) => n.userId === me.id).forEach((n) => (n.read = true));
  }));
}

/* ---------- admin ---------- */

export async function review(f: FormData) {
  await requireUser("admin");
  const approve = str(f, "decision") === "approve";
  await run("/admin", approve ? "Approved." : "Rejected.", () => mutate((db) => {
    const u = find(db.users, str(f, "id"));
    if (u.status !== "pending") throw new Fail("This request was already handled.");
    u.status = approve ? "verified" : "rejected";
    u.rejectionNote = approve ? "" : str(f, "note", 300);
    notify(db, u.id, approve ? "Your verification was approved." : "Your verification was rejected. Please resubmit.", "/dashboard");
  }));
}

export async function adminCreateUser(f: FormData) {
  await requireUser("admin");
  await run("/admin", "User created.", () => mutate((db) => {
    const role = str(f, "role") as Role;
    if (!["student", "company", "admin"].includes(role)) throw new Fail("Pick a role.");
    createUser(db, f, role);
  }));
}

export async function adminUpdateUser(f: FormData) {
  const me = await requireUser("admin");
  const id = str(f, "id");
  await run(`/admin/users/${encodeURIComponent(id)}`, "User updated.", () => mutate((db) => {
    const u = find(db.users, id);
    const status = str(f, "status") as User["status"];
    if (!["unsubmitted", "pending", "verified", "rejected"].includes(status)) throw new Fail("Pick a status.");
    if (u.id === me.id && status !== "verified") throw new Fail("You cannot unverify yourself.");
    u.name = need(f, "name", "Name");
    u.status = status;
    u.university = str(f, "university");
    u.location = str(f, "location");
    const password = String(f.get("password") ?? "");
    if (password) {
      if (password.length < 8) throw new Fail("Password needs at least 8 characters.");
      u.passwordHash = hashPassword(password);
    }
  }));
}

export async function adminDeleteUser(f: FormData) {
  const me = await requireUser("admin");
  await run("/admin", "User deleted.", () => mutate((db) => {
    const u = find(db.users, str(f, "id"));
    if (u.id === me.id) throw new Fail("You cannot delete your own account.");
    removeUser(db, u.id);
  }));
}

export async function addDegree(f: FormData) {
  await requireUser("admin");
  await run("/admin", "Degree added.", () => mutate((db) => {
    const subjects = parseSubjects(str(f, "subjects", 8000));
    if (!subjects) throw new Fail("Each subject line needs: semester, code, name, credits");
    db.degrees.push({ id: newId(), university: need(f, "university", "University"), name: need(f, "name", "Degree name"), subjects });
  }));
}
