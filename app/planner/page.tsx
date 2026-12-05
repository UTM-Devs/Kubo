import { addSubject, chooseDegree, removeSubject, saveSubjects } from "@/app/actions";
import { Field, Flash, Panel, Select, Title, type Search } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { GRADE_POINTS, gpa } from "@/lib/domain";

export default async function Planner({ searchParams }: { searchParams: Search }) {
  const user = await requireUser("student");
  const degrees = readDb().degrees.filter((d) => !user.university || d.university === user.university);
  const semesters = [...new Set(user.subjects.map((s) => s.semester))].sort((a, b) => a - b);
  return (
    <>
      <Flash search={searchParams} />
      <Title title="Semester planner" sub={`Cumulative GPA: ${gpa(user.subjects)?.toFixed(2) ?? "no grades yet"}`} />
      <Panel title="Degree" sub="Loading a different degree replaces your subjects and grades.">
        <form action={chooseDegree} className="flex gap-2">
          <Select name="degreeId" aria-label="Degree" defaultValue={user.degreeId}>{degrees.map((d) => <option key={d.id} value={d.id}>{d.university}: {d.name}</option>)}</Select>
          <Button>Load plan</Button>
        </form>
      </Panel>
      {semesters.length > 0 && (
        <>
          {/* Remove buttons point at these forms, so forms are never nested. */}
          {user.subjects.map((s) => <form key={s.id} id={`rm-${s.id}`} action={removeSubject}><input type="hidden" name="id" value={s.id} /></form>)}
          <form action={saveSubjects} className="space-y-4">
            <label className="flex w-56 items-center gap-2 text-sm font-medium">Current semester
              <Input name="currentSemester" type="number" min={1} max={8} defaultValue={user.currentSemester} />
            </label>
            {semesters.map((n) => {
              const list = user.subjects.filter((s) => s.semester === n);
              return (
                <Panel key={n} title={`Semester ${n}${n === user.currentSemester ? " (current)" : ""}`} sub={`Semester GPA: ${gpa(list)?.toFixed(2) ?? "-"}`}>
                  {list.map((s) => (
                    <div key={s.id} className="grid grid-cols-[1fr_4.5rem_5rem_auto] items-center gap-2">
                      <Input name={`name:${s.id}`} defaultValue={s.name} aria-label={`${s.code} name`} />
                      <Input name={`credits:${s.id}`} type="number" min={1} max={12} step="0.5" defaultValue={s.credits} aria-label={`${s.code} credits`} />
                      <Select name={`grade:${s.id}`} defaultValue={s.grade} aria-label={`${s.code} grade`}><option value="">-</option>{Object.keys(GRADE_POINTS).map((g) => <option key={g}>{g}</option>)}</Select>
                      <Button form={`rm-${s.id}`} variant="ghost" size="sm" aria-label={`Remove ${s.name}`}>✕</Button>
                    </div>
                  ))}
                </Panel>
              );
            })}
            <Button>Save plan and grades</Button>
          </form>
        </>
      )}
      <Panel title="Add a subject">
        <form action={addSubject} className="grid items-end gap-2 sm:grid-cols-5">
          <Field label="Semester" name="semester" type="number" min={1} max={8} required />
          <Field label="Code" name="code" required />
          <Field label="Name" name="name" required />
          <Field label="Credits" name="credits" type="number" min={1} max={12} step="0.5" required />
          <Button variant="dark">Add</Button>
        </form>
      </Panel>
    </>
  );
}
