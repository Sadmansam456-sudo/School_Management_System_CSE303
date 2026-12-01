import Link from "next/link";
import { requireRole } from "@/backend/auth";
import { displayDate, isValidDate } from "@/shared/dates";
import { query } from "@/backend/db";
import { classLabel, getAccessibleClasses } from "@/backend/school";

type HistoryProps = {
  searchParams: Promise<{
    class_id?: string;
    from?: string;
    to?: string;
    detail_class?: string;
    detail_date?: string;
  }>;
};

type SummaryRow = {
  class_id: number;
  class_name: string;
  section: string;
  attendance_date: string;
  students_marked: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
};

type DetailRow = {
  student_id: number;
  full_name: string;
  attendance_status: string;
};

export default async function AttendanceHistoryPage({ searchParams }: HistoryProps) {
  const session = await requireRole("admin", "teacher");
  const params = await searchParams;
  const classes = await getAccessibleClasses(session);
  const selectedClass = classes.find((item) => String(item.class_id) === params.class_id);
  const from = params.from && isValidDate(params.from) ? params.from : null;
  const to = params.to && isValidDate(params.to) ? params.to : null;
  const invalidRange = (params.from && !from) || (params.to && !to) || (from && to && from > to);
  const visibleClassId = selectedClass?.class_id ?? null;

  const summary = invalidRange
    ? []
    : await query<SummaryRow>(
        `SELECT ar.class_id, c.class_name, c.section, ar.attendance_date::text AS attendance_date,
                COUNT(*)::int AS students_marked,
                COUNT(*) FILTER (WHERE ar.attendance_status = 'Present')::int AS present_count,
                COUNT(*) FILTER (WHERE ar.attendance_status = 'Absent')::int AS absent_count,
                COUNT(*) FILTER (WHERE ar.attendance_status = 'Late')::int AS late_count,
                COUNT(*) FILTER (WHERE ar.attendance_status = 'Leave')::int AS leave_count
         FROM attendance_record ar
         JOIN school_class c ON c.class_id = ar.class_id
         WHERE ($1::int IS NULL OR ar.class_id = $1)
           AND ($2::date IS NULL OR ar.attendance_date >= $2)
           AND ($3::date IS NULL OR ar.attendance_date <= $3)
           AND (
             $4::int IS NULL OR EXISTS (
               SELECT 1 FROM teacher_class tc
               WHERE tc.teacher_id = $4 AND tc.class_id = ar.class_id
             )
           )
         GROUP BY ar.class_id, c.class_name, c.section, ar.attendance_date
         ORDER BY ar.attendance_date DESC, c.class_name, c.section`,
        [visibleClassId, from, to, session.role === "teacher" ? session.teacherId : null],
      );

  const detailClassId = Number(params.detail_class);
  const detailDate = params.detail_date && isValidDate(params.detail_date) ? params.detail_date : null;
  const detailIsVisible =
    Number.isInteger(detailClassId) &&
    classes.some((item) => item.class_id === detailClassId) &&
    (!selectedClass || selectedClass.class_id === detailClassId);
  const details =
    detailIsVisible && detailDate
      ? await query<DetailRow>(
          `SELECT s.student_id, s.full_name, ar.attendance_status
           FROM attendance_record ar
           JOIN student s ON s.student_id = ar.student_id
           WHERE ar.class_id = $1 AND ar.attendance_date = $2::date
             AND (
               $3::int IS NULL OR EXISTS (
                 SELECT 1 FROM teacher_class tc
                 WHERE tc.teacher_id = $3 AND tc.class_id = ar.class_id
               )
             )
           ORDER BY s.student_id`,
          [detailClassId, detailDate, session.role === "teacher" ? session.teacherId : null],
        )
      : [];

  return (
    <div className="page-wrap">
      <header className="page-heading">
        <div>
          <p className="eyebrow">TEACHER WORKSPACE</p>
          <h1>Attendance history</h1>
          <p className="muted">A clear view of class-day totals and individual marks.</p>
        </div>
        <div className="heading-actions">
          <Link className="button button-outline" href="/dashboard/teacher/attendance">
            Take attendance <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      {invalidRange && (
        <div className="notice notice-error" role="alert">
          Choose valid dates, and make sure the start date is not after the end date.
        </div>
      )}
      <section className="filter-bar">
        <form className="filter-form history-filter" method="get">
          <div className="field">
            <label htmlFor="history-class">Class</label>
            <select id="history-class" name="class_id" defaultValue={selectedClass?.class_id ?? ""}>
              <option value="">All my classes</option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.class_id} value={schoolClass.class_id}>
                  {classLabel(schoolClass)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="history-from">From</label>
            <input id="history-from" name="from" type="date" defaultValue={from ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="history-to">To</label>
            <input id="history-to" name="to" type="date" defaultValue={to ?? ""} />
          </div>
          <button className="button button-dark" type="submit">Apply filters</button>
        </form>
        <div className="date-chip"><span className="date-chip-dot" />{summary.length} class-days</div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">CLASS-DAY SUMMARIES</p>
            <h2>Attendance overview</h2>
          </div>
          <span className="count-pill">{summary.length} records</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Date</th><th>Class</th><th>Marked</th><th>Present</th><th>Absent</th><th>Late</th><th>Leave</th><th /></tr>
            </thead>
            <tbody>
              {summary.map((row) => (
                <tr key={`${row.class_id}-${row.attendance_date}`}>
                  <td>{displayDate(row.attendance_date)}</td>
                  <td><strong>{row.class_name} · {row.section}</strong></td>
                  <td>{row.students_marked}</td>
                  <td><span className="table-status present">{row.present_count}</span></td>
                  <td><span className="table-status absent">{row.absent_count}</span></td>
                  <td>{row.late_count}</td>
                  <td>{row.leave_count}</td>
                  <td>
                    <Link
                      className="text-link"
                      href={`/dashboard/teacher/history?detail_class=${row.class_id}&detail_date=${row.attendance_date}${selectedClass ? `&class_id=${selectedClass.class_id}` : ""}`}
                    >
                      Details <span aria-hidden="true">↗</span>
                    </Link>
                  </td>
                </tr>
              ))}
              {!summary.length && (
                <tr><td className="empty-table" colSpan={8}>No attendance records match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detailDate && detailIsVisible && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">STUDENT DETAILS</p>
              <h2>{displayDate(detailDate)} · {classes.find((item) => item.class_id === detailClassId)?.class_name}</h2>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Student ID</th><th>Student name</th><th>Status</th></tr></thead>
              <tbody>
                {details.map((row) => (
                  <tr key={row.student_id}>
                    <td className="id-cell">{row.student_id}</td>
                    <td><strong>{row.full_name}</strong></td>
                    <td><span className={`table-status ${row.attendance_status.toLowerCase()}`}>{row.attendance_status}</span></td>
                  </tr>
                ))}
                {!details.length && (
                  <tr><td className="empty-table" colSpan={3}>No student details for this class-day.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
