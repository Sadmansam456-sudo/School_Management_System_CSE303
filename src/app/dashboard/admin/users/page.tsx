import {
  approvePendingAccount,
  createLinkedAccount,
  rejectPendingAccount,
  updateAccountCredentials,
} from "@/backend/actions";
import { PendingProfileFields } from "@/app/components/PendingProfileFields";
import { requireRole } from "@/backend/auth";
import { query } from "@/backend/db";

type UserRecord = {
  user_id: number;
  username: string;
  email: string;
  role: string;
  teacher_id: number | null;
  student_id: number | null;
};

type TeacherOption = { teacher_id: number; full_name: string };
type StudentOption = { student_id: number; full_name: string };
type PendingRecord = {
  user_id: number;
  username: string;
  email: string;
  requested_role: "student" | "teacher";
  full_name: string;
  dob: string | null;
  gender: string | null;
  address: string | null;
  admission_date: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  class_id: number | null;
  status: string | null;
  qualification: string | null;
  specialization: string | null;
  phone_number: string | null;
  joining_date: string | null;
};
type SchoolClass = { class_id: number; class_name: string; section: string; academic_year: string };

type UsersPageProps = {
  searchParams: Promise<{ error?: string; saved?: string }>;
};

const errors: Record<string, string> = {
  invalid: "Check the account details and try again. Passwords must be at least 12 characters.",
  exists: "That username or email is already in use.",
  linked: "That teacher or student profile already has an account.",
  profile: "The selected school profile could not be found.",
  notpending: "That registration is no longer waiting for approval.",
};

export default async function AdminUsersPage({ searchParams }: UsersPageProps) {
  await requireRole("admin");
  const params = await searchParams;
  const [users, pendingAccounts, classes, teachers, students] = await Promise.all([
    query<UserRecord>(
      `SELECT user_id, username, email, role, teacher_id, student_id
       FROM app_user
       ORDER BY CASE role WHEN 'pending' THEN 0 ELSE 1 END, username`,
    ),
    query<PendingRecord>(
      `SELECT u.user_id, u.username, u.email, pa.requested_role, pa.full_name,
              pa.dob::text AS dob, pa.gender, pa.address, pa.admission_date::text AS admission_date,
              pa.guardian_name, pa.guardian_phone, pa.class_id, pa.status,
              pa.qualification, pa.specialization, pa.phone_number,
              pa.joining_date::text AS joining_date
       FROM app_user u
       JOIN pending_account pa ON pa.user_id = u.user_id
       WHERE u.role = 'pending'
       ORDER BY u.username`,
    ),
    query<SchoolClass>(
      `SELECT class_id, class_name, section, academic_year
       FROM school_class
       ORDER BY class_name, section`,
    ),
    query<TeacherOption>(
      `SELECT t.teacher_id, t.full_name
       FROM teacher t
       LEFT JOIN app_user u ON u.teacher_id = t.teacher_id
       WHERE u.user_id IS NULL
       ORDER BY t.full_name`,
    ),
    query<StudentOption>(
      `SELECT s.student_id, s.full_name
       FROM student s
       LEFT JOIN app_user u ON u.student_id = s.student_id
       WHERE u.user_id IS NULL
       ORDER BY s.student_id`,
    ),
  ]);
  const pendingUsers = users.filter((user) => user.role === "pending");

  return (
    <div className="page-wrap">
      <header className="page-heading">
        <div>
          <p className="eyebrow">ACCOUNT ADMINISTRATION</p>
          <h1>User accounts</h1>
          <p className="muted">Review registrations, connect school profiles, and manage sign-in details.</p>
        </div>
        <div className="heading-metric">
          <strong>{pendingUsers.length}</strong>
          <span>awaiting approval</span>
        </div>
      </header>

      {params.error && (
        <div className="notice notice-error" role="alert">
          {errors[params.error] ?? "The account could not be saved."}
        </div>
      )}
      {params.saved === "pending" && <div className="notice notice-success" role="status">New account submitted for approval.</div>}
      {params.saved === "approved" && <div className="notice notice-success" role="status">Account approved and the school profile was created.</div>}
      {params.saved === "rejected" && <div className="notice notice-success" role="status">Pending account rejected and removed.</div>}
      {params.saved === "updated" && <div className="notice notice-success" role="status">Account details updated.</div>}

      {pendingAccounts.length > 0 && (
        <section className="panel">
          <div className="panel-heading">
            <div><p className="eyebrow">NEW REGISTRATIONS</p><h2>Review and approve accounts</h2></div>
            <span className="count-pill">{pendingAccounts.length} pending</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Username</th><th>Email</th><th>Requested role</th><th>Profile details</th><th>Action</th></tr></thead>
              <tbody>
                {pendingAccounts.map((pending) => (
                  <tr key={pending.user_id}>
                    <td><strong>{pending.username}</strong></td>
                    <td>{pending.email}</td>
                    <td><span className="status-badge">{pending.requested_role}</span></td>
                    <td>
                      <strong>{pending.full_name}</strong>
                      {pending.requested_role === "student" ? (
                        <small>{pending.dob} · {pending.gender} · {pending.status}</small>
                      ) : (
                        <small>Joining: {pending.joining_date}{pending.specialization ? ` · ${pending.specialization}` : ""}</small>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <form action={approvePendingAccount}>
                          <input type="hidden" name="user_id" value={pending.user_id} />
                          <button className="button button-primary" type="submit">Approve</button>
                        </form>
                        <form action={rejectPendingAccount}>
                          <input type="hidden" name="user_id" value={pending.user_id} />
                          <button className="button button-outline" type="submit">Reject</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
                {pendingUsers.some((user) => !pendingAccounts.some((pending) => pending.user_id === user.user_id)) &&
                  pendingUsers.filter((user) => !pendingAccounts.some((pending) => pending.user_id === user.user_id)).map((user) => (
                    <tr key={user.user_id}>
                      <td><strong>{user.username}</strong></td>
                      <td>{user.email}</td>
                      <td><span className="status-badge">legacy</span></td>
                      <td>Missing role-specific profile data</td>
                      <td>
                        <form action={rejectPendingAccount}>
                          <input type="hidden" name="user_id" value={user.user_id} />
                          <button className="button button-outline" type="submit">Reject</button>
                        </form>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="panel form-panel">
        <div className="panel-heading">
          <div><p className="eyebrow">ADMIN PROVISIONING</p><h2>Create a new account request</h2></div>
        </div>
        <form action={createLinkedAccount} className="student-form">
          <PendingProfileFields classes={classes} includeAccountFields />
          <div className="form-actions">
            <button className="button button-primary" type="submit">Submit for approval <span aria-hidden="true">→</span></button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div><p className="eyebrow">ACCESS DIRECTORY</p><h2>All accounts</h2></div>
          <span className="count-pill">{users.length} accounts</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Login ID</th><th>Email</th><th>Role</th><th>Linked profile</th><th>Update credentials</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.user_id}>
                  <td><strong>{user.username}</strong><small>Account #{user.user_id}</small></td>
                  <td>{user.email}</td>
                  <td><span className="status-badge">{user.role}</span></td>
                  <td>{user.teacher_id ? `Teacher ${user.teacher_id}` : user.student_id ? `Student ${user.student_id}` : "Not linked"}</td>
                  <td>
                    <form action={updateAccountCredentials} className="credentials-form">
                      <input type="hidden" name="user_id" value={user.user_id} />
                      <input name="username" aria-label={`Username for account ${user.user_id}`} defaultValue={user.username} required minLength={3} maxLength={32} />
                      <input name="email" type="email" aria-label={`Email for account ${user.user_id}`} defaultValue={user.email} required maxLength={100} />
                      <input name="password" type="password" aria-label={`New password for account ${user.user_id}`} placeholder="New password (optional)" minLength={12} maxLength={72} />
                      <button className="button button-outline" type="submit">Save</button>
                    </form>
                  </td>
                </tr>
              ))}
              {!users.length && <tr><td className="empty-table" colSpan={5}>No accounts are registered yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
