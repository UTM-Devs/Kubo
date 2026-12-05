import type { Challenge, Database, Subject, User } from "./types";

export const GRADE_POINTS: Record<string, number> = {
  "A+": 4, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7,
  "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, E: 0,
};

/** Credit-weighted GPA over graded subjects only. Null when nothing is graded. */
export function gpa(subjects: Subject[]): number | null {
  let points = 0;
  let credits = 0;
  for (const s of subjects) {
    if (!(s.grade in GRADE_POINTS) || s.credits <= 0) continue;
    points += GRADE_POINTS[s.grade] * s.credits;
    credits += s.credits;
  }
  return credits ? Math.round((points / credits) * 100) / 100 : null;
}

export interface Ranked { rank: number; student: User; marks: number; solved: number }

/**
 * Ranks verified students by awarded challenge marks only (never grades or university).
 * Equal marks share a rank. Pass studentIds to rank a private subset (tracking list).
 */
export function leaderboard(db: Database, studentIds?: string[]): Ranked[] {
  const rows = db.users
    .filter((u) => u.role === "student" && u.status === "verified")
    .filter((u) => !studentIds || studentIds.includes(u.id))
    .map((student) => {
      const graded = db.submissions.filter((s) => s.studentId === student.id && s.marks !== null);
      return { rank: 0, student, marks: graded.reduce((n, s) => n + (s.marks ?? 0), 0), solved: graded.length };
    })
    .sort((a, b) => b.marks - a.marks || a.student.username.localeCompare(b.student.username));
  rows.forEach((row, i) => {
    row.rank = i > 0 && rows[i - 1].marks === row.marks ? rows[i - 1].rank : i + 1;
  });
  return rows;
}

export function isGitHubRepo(url: string): boolean {
  return /^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]*)\/[A-Za-z0-9._-]+\/?$/.test(url);
}

export function isWebUrl(url: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(url);
}

/** Deadline is a YYYY-MM-DD date, inclusive, in Sri Lanka time. */
export function acceptsSubmissions(c: Challenge, now = new Date()): boolean {
  if (!c.open) return false;
  return !c.deadline || now <= new Date(`${c.deadline}T23:59:59+05:30`);
}

export function canManageChallenge(user: User, c: Challenge): boolean {
  return user.role === "admin" || (user.role === "company" && user.status === "verified" && c.ownerId === user.id);
}

export function validMarks(marks: number, max: number): boolean {
  return Number.isInteger(marks) && marks >= 0 && marks <= max;
}

/** One subject per line: semester, code, name, credits */
export function parseSubjects(text: string): Omit<Subject, "id" | "grade">[] | null {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const out = lines.map((line) => {
    const [semester, code, name, credits] = line.split(",").map((p) => p.trim());
    return { semester: Number(semester), code, name, credits: Number(credits) };
  });
  const ok = out.every((s) => Number.isInteger(s.semester) && s.semester >= 1 && s.semester <= 8 && s.code && s.name && s.credits > 0);
  return ok && out.length ? out : null;
}

/** Removes a user and everything that depends on them. */
export function removeUser(db: Database, id: string): void {
  const challengeIds = db.challenges.filter((c) => c.ownerId === id).map((c) => c.id);
  const listIds = db.lists.filter((l) => l.companyId === id).map((l) => l.id);
  db.users = db.users.filter((u) => u.id !== id);
  db.challenges = db.challenges.filter((c) => c.ownerId !== id);
  db.submissions = db.submissions.filter((s) => s.studentId !== id && !challengeIds.includes(s.challengeId));
  db.lists = db.lists.filter((l) => l.companyId !== id);
  db.invites = db.invites.filter((i) => i.studentId !== id && !listIds.includes(i.listId));
  db.notifications = db.notifications.filter((n) => n.userId !== id);
}
