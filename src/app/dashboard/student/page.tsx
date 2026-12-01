import { notFound } from "next/navigation";
import { requireRole } from "@/backend/auth";
import { displayDate } from "@/shared/dates";
import { query } from "@/backend/db";

type StudentProfile = {
  student_id: number;
  full_name: string;
  dob: string;
  gender: string;
  address: string;
  admission_date: string;
  status: string;
  class_name: string | null;
  section: string | null;
  academic_year: string | null;
};

type AttendanceRow = { attendance_date: string; attendance_status: string; class_name: string };
type ResultRow = {
  exam_name: string;
  exam_date: string;
  academic_term: string;
  subject_name: string;
  marks_obtained: string;
  grade: string | null;
  gpa: string | null;
  remarks: string | null;
};
type FeeRow = { fee_type: string; amount: string; payment_date: string; payment_status: string };

export default async function StudentPortalPage() {
  const session = await requireRole("student");
  if (!session.studentId) notFound();

  const [profiles, attendance, results, fees] = await Promise.all([
    query<StudentProfile>(
      `SELECT s.student_id, s.full_name, s.dob::text AS dob, s.gender, s.address,
              s.admission_date::text AS admission_date, s.status,
              c.class_name, c.section, c.academic_year
       FROM student s
       LEFT JOIN school_class c ON c.class_id = s.class_id
       WHERE s.student_id = $1`,
      [session.studentId],
    ),
    query<AttendanceRow>(
      `SELECT ar.attendance_date::text AS attendance_date, ar.attendance_status, c.class_name
       FROM attendance_record ar
       JOIN school_class c ON c.class_id = ar.class_id
       WHERE ar.student_id = $1
       ORDER BY ar.attendance_date DESC
       LIMIT 20`,
      [session.studentId],
    ),
    query<ResultRow>(
      `SELECT e.exam_name, e.exam_date::text AS exam_date, e.academic_term, sub.subject_name,
              r.marks_obtained::text AS marks_obtained, r.grade, r.gpa::text AS gpa, r.remarks
       FROM result r
       JOIN examination e ON e.exam_id = r.exam_id
       JOIN subject sub ON sub.subject_id = r.subject_id
       WHERE r.student_id = $1
       ORDER BY e.exam_date DESC`,
      [session.studentId],
    ),
    query<FeeRow>(
      `SELECT fee_type, amount::text AS amount, payment_date::text AS payment_date, payment_status
       FROM fee_payment
       WHERE student_id = $1
       ORDER BY payment_date DESC`,
      [session.studentId],
    ),
  ]);
  const student = profiles[0];
  if (!student) notFound();

  return (
    <div className="page-wrap">
      <header className="page-heading">
        <div>
          <p className="eyebrow">STUDENT PORTAL</p>
          <h1>My school profile</h1>
          <p className="muted">A personal view of your school life and progress.</p>
        </div>
        <div className="student-id-card">
          <span>STUDENT ID</span>
          <strong>{student.student_id}</strong>
        </div>
      </header>

      <section className="profile-hero panel">
        <div className="profile-avatar">{student.full_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</div>
        <div className="profile-intro">
          <div className="profile-title">
            <h2>{student.full_name}</h2>
            <span className="status-badge">{student.status}</span>
          </div>
          <p>
            {student.class_name
              ? `${student.class_name} · ${student.section} · Academic year ${student.academic_year}`
              : "Class not assigned"}
          </p>
        </div>
        <div className="profile-since">
          <span>ENROLLED</span>
          <strong>{displayDate(student.admission_date)}</strong>
        </div>
      </section>

      <section className="profile-details panel">
        <div className="panel-heading">
          <div><p className="eyebrow">PERSONAL DETAILS</p><h2>Student information</h2></div>
          <span className="private-note">Visible only to you</span>
        </div>
        <div className="detail-grid">
          <div><span>Full name</span><strong>{student.full_name}</strong></div>
          <div><span>Date of birth</span><strong>{displayDate(student.dob)}</strong></div>
          <div><span>Gender</span><strong>{student.gender}</strong></div>
          <div><span>Admission date</span><strong>{displayDate(student.admission_date)}</strong></div>
          <div className="detail-wide"><span>Address</span><strong>{student.address}</strong></div>
        </div>
      </section>

      <div className="student-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><p className="eyebrow">RECENT ACTIVITY</p><h2>Attendance</h2></div>
            <span className="count-pill">{attendance.length} entries</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Date</th><th>Class</th><th>Status</th></tr></thead>
              <tbody>
                {attendance.map((row) => (
                  <tr key={`${row.attendance_date}-${row.class_name}`}>
                    <td>{displayDate(row.attendance_date)}</td>
                    <td>{row.class_name}</td>
                    <td><span className={`table-status ${row.attendance_status.toLowerCase()}`}>{row.attendance_status}</span></td>
                  </tr>
                ))}
                {!attendance.length && <tr><td className="empty-table" colSpan={3}>No attendance records yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div><p className="eyebrow">ACADEMIC RECORD</p><h2>Exam results</h2></div>
            <span className="count-pill">{results.length} results</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Exam / subject</th><th>Marks</th><th>Grade</th><th>GPA</th></tr></thead>
              <tbody>
                {results.map((row) => (
                  <tr key={`${row.exam_name}-${row.subject_name}`}>
                    <td><strong>{row.subject_name}</strong><small>{row.exam_name} · {displayDate(row.exam_date)}</small></td>
                    <td>{row.marks_obtained}</td><td>{row.grade ?? "—"}</td><td>{row.gpa ?? "—"}</td>
                  </tr>
                ))}
                {!results.length && <tr><td className="empty-table" colSpan={4}>No results have been published.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel fees-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">PAYMENT HISTORY</p><h2>Fee records</h2></div>
            <span className="count-pill">{fees.length} payments</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Fee type</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {fees.map((row) => (
                  <tr key={`${row.fee_type}-${row.payment_date}`}>
                    <td><strong>{row.fee_type}</strong></td>
                    <td>৳ {row.amount}</td>
                    <td>{displayDate(row.payment_date)}</td>
                    <td><span className={`table-status ${row.payment_status.toLowerCase()}`}>{row.payment_status}</span></td>
                  </tr>
                ))}
                {!fees.length && <tr><td className="empty-table" colSpan={4}>No fee records found.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
