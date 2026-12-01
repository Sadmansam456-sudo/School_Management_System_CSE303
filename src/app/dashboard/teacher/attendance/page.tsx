import Link from "next/link";
import { saveAttendance } from "@/backend/actions";
import { requireRole } from "@/backend/auth";
import { displayDate, isValidDate, today } from "@/shared/dates";
import { query } from "@/backend/db";
import { classLabel, getAccessibleClasses } from "@/backend/school";

type AttendancePageProps = {
  searchParams: Promise<{ class_id?: string; date?: string; error?: string; saved?: string }>;
};

type RosterRow = {
  student_id: number;
  full_name: string;
  attendance_status: string | null;
};

const statuses = ["Present", "Absent", "Late", "Leave"];

const attendanceErrors: Record<string, string> = {
  invalid: "That class, date or attendance submission was not valid. Review the roster and try again.",
  unassigned: "Your teacher account is not assigned to that class.",
  empty: "There are no active students in that class to mark.",
};

export default async function AttendancePage({ searchParams }: AttendancePageProps) {
  const session = await requireRole("admin", "teacher");
  const params = await searchParams;
  const classes = await getAccessibleClasses(session);
  const rawClassId = params.class_id ?? "";
  const selectedClass = classes.find((item) => String(item.class_id) === rawClassId) ?? classes[0];
  const date = params.date && isValidDate(params.date) ? params.date : today();
  let students: RosterRow[] = [];

  if (selectedClass) {
    students = await query<RosterRow>(
      `SELECT s.student_id, s.full_name, ar.attendance_status
       FROM student s
       LEFT JOIN attendance_record ar
         ON ar.student_id = s.student_id AND ar.attendance_date = $1::date
       WHERE s.class_id = $2 AND s.status = 'Active'
       ORDER BY s.student_id`,
      [date, selectedClass.class_id],
    );
  }

  return (
    <div className="page-wrap">
      <header className="page-heading">
        <div>
          <p className="eyebrow">TEACHER WORKSPACE</p>
          <h1>Take attendance</h1>
          <p className="muted">A quick, clear roll call for every class day.</p>
        </div>
        <div className="heading-actions">
          <Link className="button button-outline" href="/dashboard/teacher/history">
            View attendance history <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      {params.error && (
        <div className="notice notice-error" role="alert">
          {attendanceErrors[params.error] ?? "Attendance could not be saved."}
        </div>
      )}
      {params.saved && (
        <div className="notice notice-success" role="status">
          Attendance saved for {displayDate(date)}.
        </div>
      )}

      {!classes.length ? (
        <section className="empty-panel">
          <div className="empty-icon">+</div>
          <h2>No classes assigned yet</h2>
          <p>Ask an administrator to connect a class to your teacher profile.</p>
        </section>
      ) : (
        <>
          <section className="filter-bar">
            <form className="filter-form" method="get">
              <div className="field">
                <label htmlFor="class_id">Class</label>
                <select id="class_id" name="class_id" defaultValue={selectedClass?.class_id}>
                  {classes.map((schoolClass) => (
                    <option key={schoolClass.class_id} value={schoolClass.class_id}>
                      {classLabel(schoolClass)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="attendance-date">Date</label>
                <input id="attendance-date" type="date" name="date" defaultValue={date} required />
              </div>
              <button className="button button-dark" type="submit">Load roster</button>
            </form>
            <div className="date-chip">
              <span className="date-chip-dot" />
              {displayDate(date)}
            </div>
          </section>

          <section className="panel attendance-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">CLASS ROSTER</p>
                <h2>{classLabel(selectedClass!)}</h2>
              </div>
              <span className="count-pill">{students.length} students</span>
            </div>
            {students.length ? (
              <form action={saveAttendance}>
                <input type="hidden" name="class_id" value={selectedClass!.class_id} />
                <input type="hidden" name="attendance_date" value={date} />
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr><th>Student</th><th>Student ID</th><th>Mark as</th></tr>
                    </thead>
                    <tbody>
                      {students.map((student, index) => (
                        <tr key={student.student_id}>
                          <td>
                            <div className="student-cell">
                              <span className="student-index">{String(index + 1).padStart(2, "0")}</span>
                              <strong>{student.full_name}</strong>
                            </div>
                          </td>
                          <td className="id-cell">{student.student_id}</td>
                          <td>
                            <select
                              className="status-select"
                              name={`status_${student.student_id}`}
                              defaultValue={student.attendance_status ?? "Present"}
                              aria-label={`Attendance status for ${student.full_name}`}
                            >
                              {statuses.map((status) => <option key={status}>{status}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="panel-footer">
                  <span className="muted">All active students need a status before saving.</span>
                  <button className="button button-primary" type="submit">Save attendance <span aria-hidden="true">→</span></button>
                </div>
              </form>
            ) : (
              <div className="empty-table">No active students are assigned to this class.</div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
