import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/backend/actions";
import { getSession } from "@/backend/auth";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; registered?: string }>;
};

const demoAccounts = [
  { role: "Administrator", username: "demo_admin", password: "AdminDemo!2026", color: "coral" },
  { role: "Teacher", username: "demo_teacher", password: "TeacherDemo!2026", color: "blue" },
  { role: "Student", username: "demo_student", password: "StudentDemo!2026", color: "green" },
];

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getSession();
  if (session) redirect("/dashboard");
  const params = await searchParams;

  return (
    <main className="login-page">
      <section className="login-intro">
        <Link className="brand brand-light" href="/">
          <span className="brand-mark">S</span>
          <span>Schoolhouse</span>
        </Link>
        <div className="intro-copy">
          <p className="eyebrow light-eyebrow">A calmer school day starts here</p>
          <h1>One place for the people who make school work.</h1>
          <p className="intro-text">
            Attendance, student records, results and everyday admin — brought
            together in a simple school workspace.
          </p>
        </div>
        <div className="intro-foot">
          <span className="status-dot" />
          <span>Showcase environment · Synthetic records only</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-brand">
            <span className="brand-mark">S</span> Schoolhouse
          </div>
          <p className="eyebrow">Welcome back</p>
          <h2>Sign in to your workspace</h2>
          <p className="muted">Choose a demo account below or enter your details.</p>

          {params.registered && (
            <div className="notice notice-success" role="status">
              Your request is registered. An administrator must link it to a student or teacher profile before sign-in.
            </div>
          )}
          {params.error === "invalid" && (
            <div className="notice notice-error" role="alert">
              That username or password didn&apos;t match an active account.
            </div>
          )}
          {params.error === "pending" && (
            <div className="notice notice-error" role="alert">
              Your account is waiting for an administrator to approve and link it to a school profile.
            </div>
          )}

          <form action={signIn} className="form-stack">
            <label htmlFor="identity">Username or email</label>
            <input id="identity" name="identity" autoComplete="username" required />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            <button className="button button-primary button-wide" type="submit">
              Sign in <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="login-note">
            New to Schoolhouse? <Link className="text-link" href="/register">Create an account</Link>
          </p>

          <div className="demo-heading">
            <span>Try a demo role</span>
            <span className="demo-label">NO REAL STUDENT DATA</span>
          </div>
          <div className="demo-grid">
            {demoAccounts.map((account) => (
              <div className={`demo-card ${account.color}`} key={account.role}>
                <span className="demo-role">{account.role}</span>
                <code>{account.username}</code>
                <code>{account.password}</code>
              </div>
            ))}
          </div>
          <p className="login-note">
            Shared showcase accounts are for testing only. Do not enter real
            school or student information.
          </p>
        </div>
      </section>
    </main>
  );
}
