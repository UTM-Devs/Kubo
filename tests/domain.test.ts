import { test } from "node:test";
import assert from "node:assert/strict";
import { acceptsSubmissions, canManageChallenge, gpa, isGitHubRepo, leaderboard, parseSubjects, removeUser, validMarks } from "../lib/domain";
import { checkPassword, hashPassword } from "../lib/password";
import { DEMO_PASSWORD, seed } from "../lib/seed";

const subject = (grade: string, credits: number) => ({ id: grade, semester: 1, code: "X", name: "X", credits, grade });

test("GPA is credit weighted and skips ungraded subjects", () => {
  assert.equal(gpa([subject("A", 3), subject("C", 1), subject("", 3)]), 3.5);
  assert.equal(gpa([subject("", 3)]), null);
});

test("leaderboard: verified students only, marks only, ties share rank", () => {
  const db = seed();
  assert.deepEqual(leaderboard(db).map((r) => [r.student.username, r.marks, r.rank]), [["kavya", 72, 1], ["nimal", 0, 2]]);
  db.submissions[1].marks = 72;
  assert.deepEqual(leaderboard(db).map((r) => r.rank), [1, 1]);
  assert.deepEqual(leaderboard(db, ["u-s1"]).map((r) => r.student.username), ["nimal"]);
});

test("grades never change rank", () => {
  const db = seed();
  db.users.find((u) => u.id === "u-s1")!.subjects.forEach((s) => (s.grade = "A+"));
  assert.equal(leaderboard(db)[0].student.username, "kavya");
});

test("input rules", () => {
  assert.ok(isGitHubRepo("https://github.com/user/repo"));
  assert.ok(!isGitHubRepo("https://github.com.evil.test/user/repo"));
  assert.ok(!isGitHubRepo("javascript:alert(1)"));
  assert.ok(validMarks(50, 50));
  assert.ok(!validMarks(51, 50));
  assert.ok(!validMarks(1.5, 50));
  assert.equal(parseSubjects("1, A1, Intro, 3")?.length, 1);
  assert.equal(parseSubjects("9, A1, Intro, 3"), null);
});

test("deadline is inclusive in Sri Lanka time", () => {
  const c = { ...seed().challenges[0], deadline: "2026-12-05" };
  assert.ok(acceptsSubmissions(c, new Date("2026-12-05T23:00:00+05:30")));
  assert.ok(!acceptsSubmissions(c, new Date("2026-12-06T00:01:00+05:30")));
});

test("companies manage only their own challenges", () => {
  const db = seed();
  const company = db.users.find((u) => u.id === "u-co")!;
  assert.ok(!canManageChallenge(company, db.challenges[0]));
  assert.ok(canManageChallenge(company, db.challenges[1]));
});

test("deleting a company removes its challenges and lists", () => {
  const db = seed();
  removeUser(db, "u-co");
  assert.equal(db.challenges.length, 1);
  assert.equal(db.lists.length, 0);
});

test("passwords verify", () => {
  const h = hashPassword(DEMO_PASSWORD);
  assert.ok(checkPassword(DEMO_PASSWORD, h));
  assert.ok(!checkPassword("wrong", h));
});
