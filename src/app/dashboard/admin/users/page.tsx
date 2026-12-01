import {
  assignRegisteredAccount,
  createLinkedAccount,
  updateAccountCredentials,
} from "@/backend/actions";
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
  const [users, teachers, students] = await Promise.all([
    query<UserRecord>(
      `SELECT user_id, username, email, role, teacher_id, student_id
       FROM app_user
       ORDER BY CASE role WHEN 'pending' THEN 0 ELSE 1 END, username`,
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
      {params.saved === "created" && <div className="notice notice-success" role="status">Teacher/student login created.</div>}
      {params.saved === "assigned" && <div className="notice notice-success" role="status">Registration linked to a school profile.</div>}
      {params.saved === "updated" && <div className="notice notice-success" role="status">Account details updated.</div>}

      {pendingUsers.length > 0 && (
        <section className="panel">
          <div className="panel-heading">
            <div><p className="eyebrow">NEW REGISTRATIONS</p><h2>Review and link accounts</h2></div>
            <span className="count-pill">{pendingUsers.length} pending</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Username</th><th>Email</th><th>Assign role</th><th>School profile</th><th>Action</th></tr></thead>
              <tbody>
                {pendingUsers.map((user) => (
                  <tr key={user.user_id}>
                    <td>{user.username}</td>
                    <td>{user.email}</td>
                    <td colSpan={3}>
                      <form action={assignRegisteredAccount} className="account-inline-form">
                        <input type="hidden" name="user_id" value={user.user_id} />
                        <select name="role" aria-label={`Role for ${user.username}`} defaultValue="student">
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                        </select>
                        <select name="profile_id" aria-label={`School profile for ${user.username}`} defaultValue="" required>
                          <option value="" disabled>Choose profile</option>
                          <optgroup label="Students">
                            {students.map((student) => (
                              <option key={student.student_id} value={`student:${student.student_id}`}>
                                {student.student_id} · {student.full_name}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Teachers">
                            {teachers.map((teacher) => (
                              <option key={teacher.teacher_id} value={`teacher:${teacher.teacher_id}`}>
                                {teacher.teacher_id} · {teacher.full_name}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                        <button className="button button-primary" type="submit">Approve</button>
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
          <div><p className="eyebrow">ADMIN PROVISIONING</p><h2>Create a linked login</h2></div>
        </div>
        <form action={createLinkedAccount} className="student-form">
          <div className="field">
            <label htmlFor="account-role">Role</label>
            <select id="account-role" name="role" defaultValue="student">
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
            </select>
          </div>
          <div className="field field-wide">
            <label htmlFor="profile_id">Student or teacher profile ID</label>
            <select id="profile_id" name="profile_id" defaultValue="" required>
              <option value="" disabled>Choose a school profile</option>
              <optgroup label="Students">
                {students.map((student) => (
                  <option key={student.student_id} value={`student:${student.student_id}`}>
                    {student.student_id} · {student.full_name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Teachers">
                {teachers.map((teacher) => (
                  <option key={teacher.teacher_id} value={`teacher:${teacher.teacher_id}`}>
                    {teacher.teacher_id} · {teacher.full_name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor="new-username">Username</label>
            <input id="new-username" name="username" minLength={3} maxLength={32} required />
          </div>
          <div className="field">
            <label htmlFor="new-email">Email</label>
            <input id="new-email" name="email" type="email" maxLength={100} required />
          </div>
          <div className="field">
            <label htmlFor="new-password">Password</label>
            <input id="new-password" name="password" type="password" minLength={12} maxLength={72} required />
          </div>
          <div className="form-actions">
            <button className="button button-primary" type="submit">Create account <span aria-hidden="true">→</span></button>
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
