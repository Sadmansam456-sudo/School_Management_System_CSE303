import Link from "next/link";
import { requireRole } from "@/backend/auth";
import { query } from "@/backend/db";

type TableCounts = {
  school_class: number;
  student: number;
  guardian: number;
  teacher: number;
  subject: number;
  attendance_record: number;
  examination: number;
  result: number;
  fee_payment: number;
  subject_assignment: number;
  exam_log: number;
  teacher_class: number;
  app_user: number;
};

const tables: { key: keyof TableCounts; label: string; description: string }[] = [
  { key: "school_class", label: "Class", description: "Academic years, sections, and rooms" },
  { key: "student", label: "Student", description: "Enrollment and student profiles" },
  { key: "guardian", label: "Guardian", description: "Emergency and family contacts" },
  { key: "teacher", label: "Teacher", description: "Staff and teaching profiles" },
  { key: "subject", label: "Subject", description: "Courses and credit hours" },
  { key: "attendance_record", label: "Attendance_Record", description: "Daily class attendance" },
  { key: "examination", label: "Examination", description: "Class exams and terms" },
  { key: "result", label: "Result", description: "Student exam marks and grades" },
  { key: "fee_payment", label: "Fee_Payment", description: "Student fee transactions" },
  { key: "subject_assignment", label: "Subject_Assignment", description: "Teacher and subject allocation" },
  { key: "exam_log", label: "Exam_Log", description: "Deleted examination history" },
  { key: "teacher_class", label: "Teacher_Class", description: "Teacher class access" },
  { key: "app_user", label: "App_User", description: "Login identities and roles" },
];

export default async function AdminOverviewPage() {
  await requireRole("admin");
  const [counts] = await query<TableCounts>(
    `SELECT
       (SELECT COUNT(*)::int FROM school_class) AS school_class,
       (SELECT COUNT(*)::int FROM student) AS student,
       (SELECT COUNT(*)::int FROM guardian) AS guardian,
       (SELECT COUNT(*)::int FROM teacher) AS teacher,
       (SELECT COUNT(*)::int FROM subject) AS subject,
       (SELECT COUNT(*)::int FROM attendance_record) AS attendance_record,
       (SELECT COUNT(*)::int FROM examination) AS examination,
       (SELECT COUNT(*)::int FROM result) AS result,
       (SELECT COUNT(*)::int FROM fee_payment) AS fee_payment,
       (SELECT COUNT(*)::int FROM subject_assignment) AS subject_assignment,
       (SELECT COUNT(*)::int FROM exam_log) AS exam_log,
       (SELECT COUNT(*)::int FROM teacher_class) AS teacher_class,
       (SELECT COUNT(*)::int FROM app_user) AS app_user`,
  );

  return (
    <div className="page-wrap">
      <header className="page-heading">
        <div>
          <p className="eyebrow">SCHOOL MANAGEMENT</p>
          <h1>Database overview</h1>
          <p className="muted">A quick view of the connected school records and account controls.</p>
        </div>
        <div className="heading-actions">
          <Link className="button button-outline" href="/dashboard/admin/users">Manage accounts <span aria-hidden="true">→</span></Link>
          <Link className="button button-primary" href="/dashboard/admin/students">Manage students <span aria-hidden="true">→</span></Link>
        </div>
      </header>

      <section className="panel">
        <div className="panel-heading">
          <div><p className="eyebrow">RELATIONAL DATABASE</p><h2>Table records</h2></div>
          <span className="count-pill">{tables.length} connected tables</span>
        </div>
        <div className="database-table-grid">
          {tables.map((table) => (
            <article className="database-table-card" key={table.key}>
              <div>
                <h3>{table.label}</h3>
                <p>{table.description}</p>
              </div>
              <strong>{counts[table.key]}</strong>
            </article>
          ))}
        </div>
      </section>

      <div className="admin-shortcuts">
        <Link className="panel shortcut-card" href="/dashboard/admin/students">
          <span className="eyebrow">STUDENT MANAGEMENT</span>
          <strong>Create, view, update, and remove student records</strong>
          <span className="text-link">Open student records →</span>
        </Link>
        <Link className="panel shortcut-card" href="/dashboard/admin/users">
          <span className="eyebrow">ACCESS MANAGEMENT</span>
          <strong>Review sign-ups and connect teacher/student IDs</strong>
          <span className="text-link">Open user accounts →</span>
        </Link>
      </div>
    </div>
  );
}
