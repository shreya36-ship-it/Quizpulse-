import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuizPulse AI – Live AI Quiz Engine for Classrooms",
  description:
    "Generate structured classroom quizzes with AI, host real-time live rooms with QR codes, and uncover student learning gaps automatically.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
