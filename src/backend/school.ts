import "server-only";
import type { Session } from "@/backend/auth";
import { query } from "@/backend/db";

export type SchoolClass = {
  class_id: number;
  class_name: string;
  section: string;
  academic_year: string;
};

export async function getAccessibleClasses(session: Session): Promise<SchoolClass[]> {
  if (session.role === "admin") {
    return query<SchoolClass>(
      `SELECT class_id, class_name, section, academic_year
       FROM school_class
       ORDER BY class_name, section`,
    );
  }
  if (session.role !== "teacher" || !session.teacherId) return [];
  return query<SchoolClass>(
    `SELECT c.class_id, c.class_name, c.section, c.academic_year
     FROM school_class c
     JOIN teacher_class tc ON tc.class_id = c.class_id
     WHERE tc.teacher_id = $1
     ORDER BY c.class_name, c.section`,
    [session.teacherId],
  );
}

export function classLabel(schoolClass: SchoolClass): string {
  return `${schoolClass.class_name} · ${schoolClass.section} (${schoolClass.academic_year})`;
}
