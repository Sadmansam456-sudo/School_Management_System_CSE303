"use client";

import { deleteStudent } from "@/backend/actions";

export function DeleteStudentForm({ studentId }: { studentId: number }) {
  return (
    <form
      action={deleteStudent}
      onSubmit={(event) => {
        if (!window.confirm(`Delete student ${studentId}? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="student_id" value={studentId} />
      <button className="text-link danger-link" type="submit">Delete</button>
    </form>
  );
}
