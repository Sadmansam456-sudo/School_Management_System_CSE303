import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";

export type UserRole = "admin" | "teacher" | "student";

export type Session = {
  userId: string;
  username: string;
  role: UserRole;
  teacherId: number | null;
  studentId: number | null;
};

const cookieName = "school_session";
const sessionLifetime = 60 * 60 * 8;

function sessionKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random value of at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(session: Session): Promise<void> {
  const token = await new SignJWT({
    username: session.username,
    role: session.role,
    teacherId: session.teacherId,
    studentId: session.studentId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetime}s`)
    .sign(sessionKey());

  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetime,
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;

  const key = sessionKey();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    const role = payload.role;
    if (
      typeof payload.sub !== "string" ||
      typeof payload.username !== "string" ||
      (role !== "admin" && role !== "teacher" && role !== "student") ||
      (payload.teacherId !== null && typeof payload.teacherId !== "number") ||
      (payload.studentId !== null && typeof payload.studentId !== "number")
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      username: payload.username,
      role,
      teacherId: payload.teacherId,
      studentId: payload.studentId,
    };
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(...roles: UserRole[]): Promise<Session> {
  const session = await requireSession();
  if (!roles.includes(session.role)) notFound();
  return session;
}
