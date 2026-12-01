import { redirect } from "next/navigation";
import { requireSession } from "@/backend/auth";

export default async function DashboardHome() {
  const session = await requireSession();
  if (session.role === "admin") redirect("/dashboard/admin");
  if (session.role === "teacher") redirect("/dashboard/teacher/attendance");
  redirect("/dashboard/student");
}
