import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Schoolhouse | School Management",
  description: "A role-based school management showcase for administrators, teachers, and students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
