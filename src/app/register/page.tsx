import Link from "next/link";
import { redirect } from "next/navigation";
import { registerUser } from "@/backend/actions";
import { getSession } from "@/backend/auth";

type RegisterPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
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
          <p className="eyebrow light-eyebrow">Create your account</p>
          <h1>A better school day starts with the right people.</h1>
          <p className="intro-text">
            Register with your own login details. An administrator will connect
            your account to the correct school profile.
          </p>
        </div>
        <div className="intro-foot">
          <span className="status-dot" />
          <span>Account approval protects school records</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-brand">
            <span className="brand-mark">S</span> Schoolhouse
          </div>
          <p className="eyebrow">New account</p>
          <h2>Register for access</h2>
          <p className="muted">
            Registration creates a pending account. An administrator will assign
            your teacher or student profile before you can sign in.
          </p>

          {params.error === "invalid" && (
            <div className="notice notice-error" role="alert">
              Check your details. Usernames need 3–32 letters or numbers; passwords need at least 12 characters.
            </div>
          )}
          {params.error === "exists" && (
            <div className="notice notice-error" role="alert">
              That username or email is already registered.
            </div>
          )}

          <form action={registerUser} className="form-stack">
            <label htmlFor="username">Username</label>
            <input id="username" name="username" autoComplete="username" minLength={3} maxLength={32} required />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" maxLength={100} required />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={72}
              required
            />
            <button className="button button-primary button-wide" type="submit">
              Create account <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="login-note">
            Already registered? <Link className="text-link" href="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
