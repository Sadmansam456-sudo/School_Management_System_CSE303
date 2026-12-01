import Link from "next/link";
import { saveStudent } from "@/backend/actions";
import { requireRole } from "@/backend/auth";
import { displayDate } from "@/shared/dates";
import { query } from "@/backend/db";
import { classLabel, getAccessibleClasses } from "@/backend/school";
import { DeleteStudentForm } from "@/app/dashboard/admin/delete-student-form";

type AdminStudentsProps = {
  searchParams: Promise<{ q?: string; edit?: string; error?: string; saved?: string; deleted?: string }>;
};

type StudentRecord = {
  student_id: number;
  full_name: string;
  dob: string;
  gender: string;
  address: string;
  admission_date: string;
  status: string;
  class_id: number | null;
  class_name: string | null;
  section: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
};

export default async function AdminStudentsPage({ searchParams }: AdminStudentsProps) {
  const session = await requireRole("admin");
  const params = await searchParams;
  const search = params.q?.trim().slice(0, 100) ?? "";
  const editId = /^\d{1,9}$/.test(params.edit ?? "") ? Number(params.edit) : null;
  const [classes, students, editingRows, countRows] = await Promise.all([
    getAccessibleClasses(session),
    query<StudentRecord>(
      `SELECT s.student_id, s.full_name, s.dob::text AS dob, s.gender, s.address,
              s.admission_date::text AS admission_date, s.status, s.class_id,
              c.class_name, c.section,
              g.guardian_name, g.guardian_phone
       FROM student s
       LEFT JOIN school_class c ON c.class_id = s.class_id
       LEFT JOIN LATERAL (
         SELECT guardian_name, guardian_phone
         FROM guardian WHERE student_id = s.student_id
         ORDER BY guardian_name LIMIT 1
       ) g ON true
       WHERE ($1 = '' OR s.student_id::text ILIKE '%' || $1 || '%' OR s.full_name ILIKE '%' || $1 || '%')
       ORDER BY s.student_id`,
      [search],
    ),
    editId
      ? query<StudentRecord>(
          `SELECT s.student_id, s.full_name, s.dob::text AS dob, s.gender, s.address,
                  s.admission_date::text AS admission_date, s.status, s.class_id,
                  c.class_name, c.section, g.guardian_name, g.guardian_phone
           FROM student s
           LEFT JOIN school_class c ON c.class_id = s.class_id
           LEFT JOIN LATERAL (
             SELECT guardian_name, guardian_phone
             FROM guardian WHERE student_id = s.student_id
             ORDER BY guardian_name LIMIT 1
           ) g ON true
           WHERE s.student_id = $1`,
          [editId],
        )
      : Promise.resolve([] as StudentRecord[]),
    query<{ count: number }>("SELECT COUNT(*)::int AS count FROM student"),
  ]);
  const editing = editingRows[0];

  return (
    <div className="page-wrap">
      <header className="page-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>Student records</h1>
          <p className="muted">Keep student details accurate and in one place.</p>
        </div>
        <div className="heading-metric">
          <strong>{countRows[0]?.count ?? 0}</strong>
          <span>students on file</span>
        </div>
      </header>

      {params.error === "invalid" && <div className="notice notice-error" role="alert">Please check the student details and try again.</div>}
      {params.error === "exists" && <div className="notice notice-error" role="alert">That student ID is already in use.</div>}
      {params.error === "notfound" && <div className="notice notice-error" role="alert">That student record could not be found.</div>}
      {params.saved && <div className="notice notice-success" role="status">Student details saved.</div>}
      {params.deleted && <div className="notice notice-success" role="status">Student record deleted.</div>}

      <section className="panel form-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{editing ? "EDIT RECORD" : "NEW RECORD"}</p>
            <h2>{editing ? `Update ${editing.full_name}` : "Add a student"}</h2>
          </div>
          {editing && <Link className="text-link" href="/dashboard/admin/students">Cancel edit</Link>}
        </div>
        <form action={saveStudent} className="student-form">
          <input type="hidden" name="mode" value={editing ? "edit" : "create"} />
          <div className="field">
            <label htmlFor="student_id">Student ID</label>
            <input id="student_id" name="student_id" type="number" min="1" max="999999999" defaultValue={editing?.student_id} required readOnly={Boolean(editing)} />
          </div>
          <div className="field">
            <label htmlFor="full_name">Full name</label>
            <input id="full_name" name="full_name" maxLength={100} defaultValue={editing?.full_name} required />
          </div>
          <div className="field">
            <label htmlFor="dob">Date of birth</label>
            <input id="dob" name="dob" type="date" defaultValue={editing?.dob} required />
          </div>
          <div className="field">
            <label htmlFor="gender">Gender</label>
            <select id="gender" name="gender" defaultValue={editing?.gender ?? ""} required>
              <option value="" disabled>Choose</option>
              {["Male", "Female", "Other"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="field field-wide">
            <label htmlFor="address">Address</label>
            <input id="address" name="address" maxLength={250} defaultValue={editing?.address} required />
          </div>
          <div className="field">
            <label htmlFor="guardian_name">Guardian name</label>
            <input id="guardian_name" name="guardian_name" maxLength={100} defaultValue={editing?.guardian_name ?? ""} required />
          </div>
          <div className="field">
            <label htmlFor="guardian_phone">Guardian phone</label>
            <input id="guardian_phone" name="guardian_phone" maxLength={20} defaultValue={editing?.guardian_phone ?? ""} required />
          </div>
          <div className="field">
            <label htmlFor="admission_date">Admission date</label>
            <input id="admission_date" name="admission_date" type="date" defaultValue={editing?.admission_date} required />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={editing?.status ?? "Active"}>
              {["Active", "Inactive", "Graduated"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="class_id">Class</label>
            <select id="class_id" name="class_id" defaultValue={editing?.class_id ?? ""}>
              <option value="">Not assigned</option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.class_id} value={schoolClass.class_id}>{classLabel(schoolClass)}</option>
              ))}
            </select>
          </div>
          <div className="form-actions">
            <button className="button button-primary" type="submit">{editing ? "Save changes" : "Add student"} <span aria-hidden="true">→</span></button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading students-table-heading">
          <div><p className="eyebrow">SCHOOL DIRECTORY</p><h2>All students</h2></div>
          <form className="search-form" method="get">
            <label className="visually-hidden" htmlFor="student-search">Search students</label>
            <input id="student-search" name="q" placeholder="Search ID or name" defaultValue={search} />
            <button className="button button-dark" type="submit">Search</button>
            {search && <Link className="text-link" href="/dashboard/admin/students">Clear</Link>}
          </form>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>ID / student</th><th>Class</th><th>Date of birth</th><th>Guardian</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.student_id}>
                  <td><strong>{student.full_name}</strong><small className="id-cell">{student.student_id}</small></td>
                  <td>{student.class_name ? `${student.class_name} · ${student.section}` : "Unassigned"}</td>
                  <td>{displayDate(student.dob)}</td>
                  <td>{student.guardian_name ?? "—"}<small>{student.guardian_phone ?? ""}</small></td>
                  <td><span className={`status-badge ${student.status.toLowerCase()}`}>{student.status}</span></td>
                  <td>
                    <div className="row-actions">
                      <Link className="text-link" href={`/dashboard/admin/students?edit=${student.student_id}`}>Edit</Link>
                      <DeleteStudentForm studentId={student.student_id} />
                    </div>
                  </td>
                </tr>
              ))}
              {!students.length && <tr><td className="empty-table" colSpan={6}>No student records match your search.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
