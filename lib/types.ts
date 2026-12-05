export type Role = "student" | "company" | "admin";
export type Status = "unsubmitted" | "pending" | "verified" | "rejected";

export interface Subject { id: string; semester: number; code: string; name: string; credits: number; grade: string }
export interface Project { id: string; title: string; description: string; repoUrl: string; webUrl: string; cover: string }
export interface Certificate { id: string; title: string; issuer: string; url: string }

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: Role;
  name: string;
  status: Status;
  rejectionNote: string;
  bio: string;
  // student
  university: string;
  studentId: string;
  degreeId: string;
  currentSemester: number;
  subjects: Subject[];
  projects: Project[];
  certificates: Certificate[];
  // company
  location: string;
  regNumber: string;
  website: string;
  // verification upload
  document: string;
}

export interface Degree { id: string; university: string; name: string; subjects: Omit<Subject, "id" | "grade">[] }
export interface Challenge { id: string; ownerId: string; title: string; description: string; maxMarks: number; deadline: string; open: boolean }
export interface Submission { id: string; challengeId: string; studentId: string; repoUrl: string; submittedAt: string; marks: number | null; feedback: string }
export interface TrackingList { id: string; companyId: string; name: string }
export interface Invite { id: string; listId: string; studentId: string; state: "invited" | "joined" | "declined" }
export interface Notification { id: string; userId: string; text: string; href: string; read: boolean; at: string }
export interface StoredFile { name: string; ownerId: string; kind: "document" | "cover"; mime: string }

export interface Database {
  users: User[];
  degrees: Degree[];
  challenges: Challenge[];
  submissions: Submission[];
  lists: TrackingList[];
  invites: Invite[];
  notifications: Notification[];
  files: StoredFile[];
}
