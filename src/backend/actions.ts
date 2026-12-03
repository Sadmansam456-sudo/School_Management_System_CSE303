"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, requireRole, type UserRole } from "@/backend/auth";
import { isValidDate } from "@/shared/dates";
import { getSql, query } from "@/backend/db";

type UserRow = {
  user_id: number;
  username: string;
  password_hash: string;
  role: string;
  teacher_id: number | null;
  student_id: number | null;
};

type PendingAccountRow = {
  user_id: number;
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

const attendanceStatuses = ["Present", "Absent", "Late", "Leave"] as const;

function isUserRole(role: string): role is UserRole {
  return role === "admin" || role === "teacher" || role === "student";
}

function isAttendanceStatus(value: FormDataEntryValue | null): value is (typeof attendanceStatuses)[number] {
  return typeof value === "string" && attendanceStatuses.some((status) => status === value);
}

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function validUsername(value: string): boolean {
  return /^[A-Za-z0-9._-]{3,32}$/.test(value);
}

function validEmail(value: string): boolean {
  return value.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validPassword(value: string): boolean {
  return value.length >= 12 && new TextEncoder().encode(value).length <= 72;
}

function validRoleId(value: string): number | null {
  if (!/^[1-9]\d{0,8}$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export async function registerUser(formData: FormData): Promise<void> {
  const username = field(formData, "username");
  const email = field(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = field(formData, "role");
  const fullName = field(formData, "full_name");
  const classId = field(formData, "class_id") ? validRoleId(field(formData, "class_id")) : null;

  if (
    !validUsername(username) ||
    !validEmail(email) ||
    !validPassword(password) ||
    (role !== "student" && role !== "teacher") ||
    !fullName ||
    fullName.length > 100 ||
    (field(formData, "class_id") && !classId)
  ) {
    redirect("/register?error=invalid");
  }

  if (role === "student") {
    const dob = field(formData, "dob");
    const gender = field(formData, "gender");
    const address = field(formData, "address");
    const guardianName = field(formData, "guardian_name");
    const guardianPhone = field(formData, "guardian_phone");
    const admissionDate = field(formData, "admission_date");
    const status = field(formData, "status");
    if (
      !isValidDate(dob) ||
      !["Male", "Female", "Other"].includes(gender) ||
      !address ||
      address.length > 250 ||
      !guardianName ||
      guardianName.length > 100 ||
      !guardianPhone ||
      guardianPhone.length > 20 ||
      !isValidDate(admissionDate) ||
      !["Active", "Inactive", "Graduated"].includes(status)
    ) {
      redirect("/register?error=invalid");
    }
  } else if (!isValidDate(field(formData, "joining_date"))) {
    redirect("/register?error=invalid");
  }

  const existing = await query<{ user_id: number }>(
    `SELECT user_id FROM app_user
     WHERE lower(username) = lower($1) OR lower(email) = lower($2)
     LIMIT 1`,
    [username, email],
  );
  if (existing.length) redirect("/register?error=exists");

  const passwordHash = await bcrypt.hash(password, 12);
  const sql = getSql();
  await sql.transaction([
    sql`INSERT INTO app_user (username, email, password_hash, role)
        VALUES (${username}, ${email}, ${passwordHash}, 'pending')
        RETURNING user_id`,
  ]);
  const created = await query<{ user_id: number }>(
    "SELECT user_id FROM app_user WHERE lower(username) = lower($1) LIMIT 1",
    [username],
  );
  const userId = created[0]?.user_id;
  if (!userId) redirect("/register?error=invalid");

  if (role === "student") {
    await query(
      `INSERT INTO pending_account
       (user_id, requested_role, full_name, dob, gender, address, admission_date,
        guardian_name, guardian_phone, class_id, status)
       VALUES ($1, 'student', $2, $3::date, $4, $5, $6::date, $7, $8, $9, $10)`,
      [
        userId,
        fullName,
        field(formData, "dob"),
        field(formData, "gender"),
        field(formData, "address"),
        field(formData, "admission_date"),
        field(formData, "guardian_name"),
        field(formData, "guardian_phone"),
        classId,
        field(formData, "status"),
      ],
    );
  } else {
    await query(
      `INSERT INTO pending_account
       (user_id, requested_role, full_name, qualification, specialization, phone_number, joining_date)
       VALUES ($1, 'teacher', $2, $3, $4, $5, $6::date)`,
      [
        userId,
        fullName,
        field(formData, "qualification") || null,
        field(formData, "specialization") || null,
        field(formData, "phone_number") || null,
        field(formData, "joining_date"),
      ],
    );
  }
  redirect("/login?registered=1");
}

export async function signIn(formData: FormData): Promise<void> {
  const identity = field(formData, "identity").toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!identity || identity.length > 200 || !password || password.length > 200) {
    redirect("/login?error=invalid");
  }

  const users = await query<UserRow>(
    `SELECT user_id, username, password_hash, role, teacher_id, student_id
     FROM app_user
     WHERE lower(username) = $1 OR lower(email) = $1
     LIMIT 1`,
    [identity],
  );
  const user = users[0];
  const matches = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (user && matches && user.role === "pending") {
    redirect("/login?error=pending");
  }
  if (!user || !matches || !isUserRole(user.role)) {
    redirect("/login?error=invalid");
  }

  await createSession({
    userId: String(user.user_id),
    username: user.username,
    role: user.role,
    teacherId: user.teacher_id,
    studentId: user.student_id,
  });
  redirect("/dashboard");
}

export async function signOut(): Promise<void> {
  (await cookies()).delete("school_session");
  redirect("/login");
}

export async function saveAttendance(formData: FormData): Promise<void> {
  const session = await requireRole("admin", "teacher");
  const classId = validRoleId(field(formData, "class_id"));
  const date = field(formData, "attendance_date");
  if (!classId || !isValidDate(date)) {
    redirect("/dashboard/teacher/attendance?error=invalid");
  }

  if (session.role === "teacher") {
    if (!session.teacherId) redirect("/dashboard/teacher/attendance?error=unassigned");
    const assigned = await query<{ class_id: number }>(
      `SELECT class_id FROM teacher_class
       WHERE teacher_id = $1 AND class_id = $2`,
      [session.teacherId, classId],
    );
    if (!assigned.length) redirect("/dashboard/teacher/attendance?error=unassigned");
  } else {
    const found = await query<{ class_id: number }>(
      "SELECT class_id FROM school_class WHERE class_id = $1",
      [classId],
    );
    if (!found.length) redirect("/dashboard/teacher/attendance?error=invalid");
  }

  const roster = await query<{ student_id: number }>(
    `SELECT student_id FROM student
     WHERE class_id = $1 AND status = 'Active'
     ORDER BY student_id`,
    [classId],
  );
  if (!roster.length) redirect("/dashboard/teacher/attendance?error=empty");

  const values: unknown[] = [];
  const rows = roster.map(({ student_id }, index) => {
    const entries = formData.getAll(`status_${student_id}`);
    const status = entries.length === 1 ? entries[0] : null;
    if (!isAttendanceStatus(status)) {
      redirect("/dashboard/teacher/attendance?error=invalid");
    }
    values.push(student_id, classId, date, status);
    const offset = index * 4;
    return `($${offset + 1}, $${offset + 2}, $${offset + 3}::date, $${offset + 4})`;
  });
  const sql = getSql();
  await sql.query(
    `INSERT INTO attendance_record (student_id, class_id, attendance_date, attendance_status)
     VALUES ${rows.join(", ")}
     ON CONFLICT (student_id, attendance_date)
     DO UPDATE SET class_id = EXCLUDED.class_id,
                   attendance_status = EXCLUDED.attendance_status`,
    values,
  );

  revalidatePath("/dashboard/teacher/attendance");
  revalidatePath("/dashboard/teacher/history");
  revalidatePath("/dashboard/student");
  redirect(`/dashboard/teacher/attendance?class_id=${classId}&date=${date}&saved=1`);
}

export async function saveStudent(formData: FormData): Promise<void> {
  await requireRole("admin");
  const mode = field(formData, "mode");
  const studentId = validRoleId(field(formData, "student_id"));
  const name = field(formData, "full_name");
  const dob = field(formData, "dob");
  const gender = field(formData, "gender");
  const address = field(formData, "address");
  const guardianName = field(formData, "guardian_name");
  const guardianPhone = field(formData, "guardian_phone");
  const admissionDate = field(formData, "admission_date");
  const status = field(formData, "status");
  const classIdText = field(formData, "class_id");
  const classId = classIdText ? validRoleId(classIdText) : null;

  if (
    !studentId ||
    !name ||
    name.length > 100 ||
    !isValidDate(dob) ||
    !["Male", "Female", "Other"].includes(gender) ||
    !address ||
    address.length > 250 ||
    !guardianName ||
    guardianName.length > 100 ||
    !guardianPhone ||
    guardianPhone.length > 20 ||
    !isValidDate(admissionDate) ||
    !["Active", "Inactive", "Graduated"].includes(status) ||
    (classIdText && !classId) ||
    (mode !== "create" && mode !== "edit")
  ) {
    redirect("/dashboard/admin/students?error=invalid");
  }

  const existing = await query<{ student_id: number }>(
    "SELECT student_id FROM student WHERE student_id = $1",
    [studentId],
  );
  if (mode === "create" && existing.length) redirect("/dashboard/admin/students?error=exists");
  if (mode === "edit" && !existing.length) redirect("/dashboard/admin/students?error=notfound");

  const sql = getSql();
  if (mode === "create") {
    await sql.transaction([
      sql`INSERT INTO student
          (student_id, full_name, dob, gender, address, admission_date, status, class_id)
          VALUES (${studentId}, ${name}, ${dob}, ${gender}, ${address}, ${admissionDate}, ${status}, ${classId})`,
      sql`INSERT INTO guardian (student_id, guardian_name, guardian_phone)
          VALUES (${studentId}, ${guardianName}, ${guardianPhone})`,
    ]);
  } else {
    await sql.transaction([
      sql`UPDATE student SET full_name = ${name}, dob = ${dob}, gender = ${gender},
          address = ${address}, admission_date = ${admissionDate}, status = ${status},
          class_id = ${classId}, updated_at = CURRENT_TIMESTAMP
          WHERE student_id = ${studentId}`,
      sql`DELETE FROM guardian WHERE student_id = ${studentId}`,
      sql`INSERT INTO guardian (student_id, guardian_name, guardian_phone)
          VALUES (${studentId}, ${guardianName}, ${guardianPhone})`,
    ]);
  }
  revalidatePath("/dashboard/admin/students");
  redirect("/dashboard/admin/students?saved=1");
}

export async function deleteStudent(formData: FormData): Promise<void> {
  await requireRole("admin");
  const studentId = validRoleId(field(formData, "student_id"));
  if (!studentId) redirect("/dashboard/admin/students?error=invalid");
  const deleted = await query<{ student_id: number }>(
    "DELETE FROM student WHERE student_id = $1 RETURNING student_id",
    [studentId],
  );
  if (!deleted.length) redirect("/dashboard/admin/students?error=notfound");
  revalidatePath("/dashboard/admin/students");
  redirect("/dashboard/admin/students?deleted=1");
}

export async function createLinkedAccount(formData: FormData): Promise<void> {
  await requireRole("admin");
  const role = field(formData, "role");
  const username = field(formData, "username");
  const email = field(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = field(formData, "full_name");
  const classId = field(formData, "class_id") ? validRoleId(field(formData, "class_id")) : null;
  const destination = "/dashboard/admin/users";

  if (
    (role !== "teacher" && role !== "student") ||
    !validUsername(username) ||
    !validEmail(email) ||
    !validPassword(password) ||
    !fullName ||
    fullName.length > 100 ||
    (field(formData, "class_id") && !classId)
  ) {
    redirect(`${destination}?error=invalid`);
  }

  if (role === "student") {
    if (
      !isValidDate(field(formData, "dob")) ||
      !["Male", "Female", "Other"].includes(field(formData, "gender")) ||
      !field(formData, "address") ||
      field(formData, "address").length > 250 ||
      !field(formData, "guardian_name") ||
      field(formData, "guardian_name").length > 100 ||
      !field(formData, "guardian_phone") ||
      field(formData, "guardian_phone").length > 20 ||
      !isValidDate(field(formData, "admission_date")) ||
      !["Active", "Inactive", "Graduated"].includes(field(formData, "status"))
    ) {
      redirect(`${destination}?error=invalid`);
    }
  } else if (!isValidDate(field(formData, "joining_date"))) {
    redirect(`${destination}?error=invalid`);
  }

  const existing = await query<{ user_id: number }>(
    `SELECT user_id FROM app_user
     WHERE lower(username) = lower($1) OR lower(email) = lower($2)
     LIMIT 1`,
    [username, email],
  );
  if (existing.length) redirect(`${destination}?error=exists`);

  const passwordHash = await bcrypt.hash(password, 12);
  await query(
    `INSERT INTO app_user (username, email, password_hash, role)
     VALUES ($1, $2, $3, 'pending')`,
    [username, email, passwordHash],
  );
  const created = await query<{ user_id: number }>(
    "SELECT user_id FROM app_user WHERE lower(username) = lower($1) LIMIT 1",
    [username],
  );
  const userId = created[0]?.user_id;
  if (!userId) redirect(`${destination}?error=invalid`);

  if (role === "student") {
    const dob = field(formData, "dob");
    const gender = field(formData, "gender");
    const address = field(formData, "address");
    const guardianName = field(formData, "guardian_name");
    const guardianPhone = field(formData, "guardian_phone");
    const admissionDate = field(formData, "admission_date");
    const status = field(formData, "status");
    if (
      !isValidDate(dob) ||
      !["Male", "Female", "Other"].includes(gender) ||
      !address ||
      address.length > 250 ||
      !guardianName ||
      guardianName.length > 100 ||
      !guardianPhone ||
      !isValidDate(admissionDate) ||
      !["Active", "Inactive", "Graduated"].includes(status)
    ) {
      redirect(`${destination}?error=invalid`);
    }
    await query(
      `INSERT INTO pending_account
       (user_id, requested_role, full_name, dob, gender, address, admission_date,
        guardian_name, guardian_phone, class_id, status)
       VALUES ($1, 'student', $2, $3::date, $4, $5, $6::date, $7, $8, $9, $10)`,
      [
        userId, fullName, dob, gender, address, admissionDate,
        guardianName, guardianPhone, classId, status,
      ],
    );
  } else {
    const joiningDate = field(formData, "joining_date");
    if (!isValidDate(joiningDate)) redirect(`${destination}?error=invalid`);
    await query(
      `INSERT INTO pending_account
       (user_id, requested_role, full_name, qualification, specialization, phone_number, joining_date)
       VALUES ($1, 'teacher', $2, $3, $4, $5, $6::date)`,
      [
        userId,
        fullName,
        field(formData, "qualification") || null,
        field(formData, "specialization") || null,
        field(formData, "phone_number") || null,
        joiningDate,
      ],
    );
  }
  revalidatePath(destination);
  redirect(`${destination}?saved=pending`);
}

export async function approvePendingAccount(formData: FormData): Promise<void> {
  await requireRole("admin");
  const userId = validRoleId(field(formData, "user_id"));
  const destination = "/dashboard/admin/users";
  if (!userId) redirect(`${destination}?error=invalid`);

  const rows = await query<PendingAccountRow>(
    `SELECT pa.*
     FROM pending_account pa
     JOIN app_user u ON u.user_id = pa.user_id
     WHERE pa.user_id = $1 AND u.role = 'pending'`,
    [userId],
  );
  const pending = rows[0];
  if (!pending) redirect(`${destination}?error=notpending`);

  const sql = getSql();
  if (pending.requested_role === "student") {
    if (
      !pending.full_name ||
      !pending.dob ||
      !pending.gender ||
      !pending.address ||
      !pending.admission_date ||
      !pending.guardian_name ||
      !pending.guardian_phone ||
      !pending.status
    ) {
      redirect(`${destination}?error=invalid`);
    }
    const next = await query<{ student_id: number }>(
      "SELECT COALESCE(MAX(student_id), 0) + 1 AS student_id FROM student",
    );
    const studentId = next[0].student_id;
    await sql.transaction([
      sql`INSERT INTO student
          (student_id, full_name, dob, gender, address, admission_date, status, class_id)
          VALUES (${studentId}, ${pending.full_name}, ${pending.dob}, ${pending.gender},
                  ${pending.address}, ${pending.admission_date}, ${pending.status}, ${pending.class_id})`,
      sql`INSERT INTO guardian (student_id, guardian_name, guardian_phone)
          VALUES (${studentId}, ${pending.guardian_name}, ${pending.guardian_phone})`,
      sql`UPDATE app_user SET role = 'student', student_id = ${studentId}
          WHERE user_id = ${userId} AND role = 'pending'`,
      sql`DELETE FROM pending_account WHERE user_id = ${userId}`,
    ]);
  } else {
    if (!pending.full_name || !pending.joining_date) {
      redirect(`${destination}?error=invalid`);
    }
    const next = await query<{ teacher_id: number }>(
      "SELECT COALESCE(MAX(teacher_id), 0) + 1 AS teacher_id FROM teacher",
    );
    const teacherId = next[0].teacher_id;
    await sql.transaction([
      sql`INSERT INTO teacher
          (teacher_id, full_name, qualification, specialization, phone_number, email, joining_date)
          VALUES (${teacherId}, ${pending.full_name}, ${pending.qualification},
                  ${pending.specialization}, ${pending.phone_number},
                  (SELECT email FROM app_user WHERE user_id = ${userId}),
                  ${pending.joining_date})`,
      sql`UPDATE app_user SET role = 'teacher', teacher_id = ${teacherId}
          WHERE user_id = ${userId} AND role = 'pending'`,
      sql`DELETE FROM pending_account WHERE user_id = ${userId}`,
    ]);
  }

  revalidatePath(destination);
  revalidatePath("/dashboard/admin/students");
  redirect(`${destination}?saved=approved`);
}

export async function rejectPendingAccount(formData: FormData): Promise<void> {
  await requireRole("admin");
  const userId = validRoleId(field(formData, "user_id"));
  if (!userId) redirect("/dashboard/admin/users?error=invalid");
  await query(
    `DELETE FROM app_user
     WHERE user_id = $1 AND role = 'pending'`,
    [userId],
  );
  revalidatePath("/dashboard/admin/users");
  redirect("/dashboard/admin/users?saved=rejected");
}

export async function assignRegisteredAccount(formData: FormData): Promise<void> {
  await requireRole("admin");
  const userId = validRoleId(field(formData, "user_id"));
  const role = field(formData, "role");
  const [profileRole, rawProfileId] = field(formData, "profile_id").split(":");
  const profileId = validRoleId(rawProfileId ?? "");
  const destination = "/dashboard/admin/users";

  if (!userId || !profileId || profileRole !== role || (role !== "teacher" && role !== "student")) {
    redirect(`${destination}?error=invalid`);
  }

  const pending = await query<{ user_id: number }>(
    "SELECT user_id FROM app_user WHERE user_id = $1 AND role = 'pending'",
    [userId],
  );
  if (!pending.length) redirect(`${destination}?error=notpending`);

  const profile = role === "teacher"
    ? await query<{ teacher_id: number }>("SELECT teacher_id FROM teacher WHERE teacher_id = $1", [profileId])
    : await query<{ student_id: number }>("SELECT student_id FROM student WHERE student_id = $1", [profileId]);
  if (!profile.length) redirect(`${destination}?error=profile`);

  const linked = role === "teacher"
    ? await query<{ user_id: number }>("SELECT user_id FROM app_user WHERE teacher_id = $1", [profileId])
    : await query<{ user_id: number }>("SELECT user_id FROM app_user WHERE student_id = $1", [profileId]);
  if (linked.length) redirect(`${destination}?error=linked`);

  if (role === "teacher") {
    await query(
      `UPDATE app_user SET role = 'teacher', teacher_id = $1
       WHERE user_id = $2`,
      [profileId, userId],
    );
  } else {
    await query(
      `UPDATE app_user SET role = 'student', student_id = $1
       WHERE user_id = $2`,
      [profileId, userId],
    );
  }
  revalidatePath(destination);
  redirect(`${destination}?saved=assigned`);
}

export async function updateAccountCredentials(formData: FormData): Promise<void> {
  await requireRole("admin");
  const userId = validRoleId(field(formData, "user_id"));
  const username = field(formData, "username");
  const email = field(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const destination = "/dashboard/admin/users";

  if (
    !userId ||
    !validUsername(username) ||
    !validEmail(email) ||
    (password && !validPassword(password))
  ) {
    redirect(`${destination}?error=invalid`);
  }

  const existing = await query<{ user_id: number }>(
    `SELECT user_id FROM app_user
     WHERE (lower(username) = lower($1) OR lower(email) = lower($2))
       AND user_id <> $3
     LIMIT 1`,
    [username, email, userId],
  );
  if (existing.length) redirect(`${destination}?error=exists`);

  if (password) {
    const passwordHash = await bcrypt.hash(password, 12);
    await query(
      `UPDATE app_user
       SET username = $1, email = $2, password_hash = $3
       WHERE user_id = $4`,
      [username, email, passwordHash, userId],
    );
  } else {
    await query(
      "UPDATE app_user SET username = $1, email = $2 WHERE user_id = $3",
      [username, email, userId],
    );
  }
  revalidatePath(destination);
  redirect(`${destination}?saved=updated`);
}
