import type { Database, Degree, Role, User } from "./types";
import { hashPassword } from "./password";

export const DEMO_PASSWORD = "kubo1234";

export function blankUser(id: string, username: string, role: Role, name: string, passwordHash: string): User {
  return {
    id, username, role, name, passwordHash,
    status: role === "admin" ? "verified" : "unsubmitted",
    rejectionNote: "", bio: "", university: "", studentId: "", degreeId: "", currentSemester: 1,
    subjects: [], projects: [], certificates: [], location: "", regNumber: "", website: "", document: "",
  };
}

// Sample plans for the demo only. Replace with the official syllabi.
const plan: Degree["subjects"] = [
  { semester: 1, code: "ICT101", name: "Programming Fundamentals", credits: 3 },
  { semester: 1, code: "ICT102", name: "Computer Systems", credits: 3 },
  { semester: 1, code: "ICT103", name: "Mathematics for Computing", credits: 2 },
  { semester: 2, code: "ICT104", name: "Object Oriented Programming", credits: 3 },
  { semester: 2, code: "ICT105", name: "Database Systems", credits: 3 },
  { semester: 3, code: "ICT201", name: "Data Structures and Algorithms", credits: 3 },
  { semester: 3, code: "ICT202", name: "Web Technologies", credits: 3 },
  { semester: 4, code: "ICT203", name: "Software Engineering", credits: 3 },
];

export function seed(): Database {
  const pw = hashPassword(DEMO_PASSWORD);
  const make = (id: string, username: string, role: Role, name: string, extra: Partial<User> = {}): User => ({
    ...blankUser(id, username, role, name, pw), status: "verified", ...extra,
  });
  const student = (id: string, username: string, name: string, university: string, degreeId: string, extra: Partial<User> = {}) =>
    make(id, username, "student", name, {
      university, degreeId, currentSemester: 3, studentId: `DEMO/${id}`,
      subjects: plan.map((s, i) => ({ ...s, id: `${id}-s${i}`, grade: "" })), ...extra,
    });

  return {
    degrees: [
      { id: "d-uwu", university: "Uva Wellassa University", name: "BICT (sample plan)", subjects: plan },
      { id: "d-uoc", university: "University of Colombo", name: "BSc in IT (sample plan)", subjects: plan },
    ],
    users: [
      make("u-admin", "admin", "admin", "Kubo Admin"),
      make("u-co", "acme", "company", "Acme Labs (demo)", { location: "Colombo", regNumber: "DEMO-0001", bio: "Fictional software company used for the demo." }),
      student("u-s1", "nimal", "Nimal (demo)", "Uva Wellassa University", "d-uwu", { bio: "Interested in web development." }),
      student("u-s2", "kavya", "Kavya (demo)", "University of Colombo", "d-uoc"),
      student("u-s3", "ashan", "Ashan (demo)", "Uva Wellassa University", "d-uwu", { status: "pending" }),
    ],
    challenges: [
      { id: "c-1", ownerId: "u-admin", title: "REST API for a library", description: "Build a small REST API with CRUD for books and members. Include a README and tests.", maxMarks: 100, deadline: "", open: true },
      { id: "c-2", ownerId: "u-co", title: "Responsive pricing page", description: "Build an accessible, responsive pricing page. Explain your layout decisions in the README.", maxMarks: 50, deadline: "", open: true },
    ],
    submissions: [
      { id: "sub-1", challengeId: "c-1", studentId: "u-s2", repoUrl: "https://github.com/example/library-api", submittedAt: "2026-12-01T10:00:00Z", marks: 72, feedback: "Clean structure. Add more tests." },
      { id: "sub-2", challengeId: "c-1", studentId: "u-s1", repoUrl: "https://github.com/example/books-service", submittedAt: "2026-12-02T10:00:00Z", marks: null, feedback: "" },
    ],
    lists: [{ id: "l-1", companyId: "u-co", name: "2027 Interns" }],
    invites: [],
    notifications: [],
    files: [],
  };
}
