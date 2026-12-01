import Link from "next/link";
import { signOut } from "@/backend/actions";
import { requireSession } from "@/backend/auth";

const roleLabels = {
  admin: "School administrator",
  teacher: "Teacher workspace",
  student: "Student portal",
};

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireSession();
  const navigation =
    session.role === "admin"
      ? [
          { href: "/dashboard/admin", label: "Database overview", icon: "01" },
          { href: "/dashboard/admin/students", label: "Student records", icon: "02" },
          { href: "/dashboard/admin/users", label: "User accounts", icon: "03" },
          { href: "/dashboard/teacher/attendance", label: "Take attendance", icon: "04" },
          { href: "/dashboard/teacher/history", label: "Attendance history", icon: "05" },
        ]
      : session.role === "teacher"
        ? [
            { href: "/dashboard/teacher/attendance", label: "Take attendance", icon: "01" },
            { href: "/dashboard/teacher/history", label: "Attendance history", icon: "02" },
          ]
        : [{ href: "/dashboard/student", label: "My school profile", icon: "01" }];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand sidebar-brand" href="/dashboard">
          <span className="brand-mark">S</span>
          <span>Schoolhouse</span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <div className="role-pill">
          <span className="role-indicator" />
          {roleLabels[session.role]}
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link className="nav-link" href={item.href} key={item.href}>
              <span className="nav-number">{item.icon}</span>
              {item.label}
              <span className="nav-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon">?</span>
            <strong>Need a hand?</strong>
            <p>This is a demo workspace with sample school records.</p>
          </div>
          <div className="profile-chip">
            <div className="avatar">{session.username.slice(0, 1).toUpperCase()}</div>
            <div className="profile-name">
              <strong>{session.username}</strong>
              <span>{session.role}</span>
            </div>
            <form action={signOut}>
              <button className="icon-button" aria-label="Sign out" title="Sign out">
                ↗
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
