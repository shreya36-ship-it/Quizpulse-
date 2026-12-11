import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Sparkles,
  QrCode,
  BarChart3,
  Brain,
  CheckCircle2,
  Users,
  ArrowRight,
  Zap,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <section className="relative overflow-hidden bg-white py-20 sm:py-28 border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-semibold text-indigo-700 mb-6">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Real-Time Classroom Assessment
          </div>
          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            Make Every Classroom{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Interactive
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
            Generate curriculum-aligned quizzes in seconds from any topic or PDF, launch live synchronized sessions with a single QR code, and turn classroom responses into actionable AI learning insights.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-md hover:bg-indigo-700 transition"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/join"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-800 shadow-sm hover:bg-slate-50 transition"
            >
              Student Join Quiz
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-base font-semibold text-indigo-600 hover:bg-indigo-50 transition"
            >
              Teacher Login
            </Link>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-bold text-slate-900">Built for Modern Classrooms</h2>
          <p className="mt-3 text-slate-600">
            Everything teachers need to assess comprehension live and close learning gaps immediately.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Sparkles,
              title: "AI Quiz & PDF Generator",
              desc: "Enter a topic or upload lecture PDFs to generate validated MCQs, True/False, and Fill-in-the-Blank questions.",
            },
            {
              icon: QrCode,
              title: "Instant QR & Room Codes",
              desc: "Students join from any phone or laptop in seconds without needing to register an account.",
            },
            {
              icon: BarChart3,
              title: "Live Leaderboards & Timers",
              desc: "Server-authoritative countdowns, speed bonuses, and real-time answer distribution charts.",
            },
            {
              icon: Brain,
              title: "AI Learning Gap Insights",
              desc: "Post-quiz AI diagnostics pinpoint weak concepts, common misconceptions, and revision questions.",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-4">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="how-it-works" className="bg-white py-20 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-slate-900 mb-14">How It Works</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Generate & Customize",
                desc: "Specify your learning objective or upload a PDF. Edit, reorder, or regenerate AI questions before saving.",
              },
              {
                step: "02",
                title: "Launch Live Classroom",
                desc: "Project the 6-character room code or QR code. Watch students enter the lobby and control question pacing.",
              },
              {
                step: "03",
                title: "Analyze & Remediate",
                desc: "Inspect real-time accuracy charts and let AI identify weak concepts and generate follow-up revision tasks.",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl bg-slate-50 p-8 border border-slate-200">
                <span className="text-sm font-extrabold text-indigo-600">STEP {item.step}</span>
                <h3 className="mt-2 text-xl font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="benefits" className="py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <Users className="h-6 w-6 text-indigo-600" />
              <h3 className="text-2xl font-bold text-slate-900">For Teachers</h3>
            </div>
            <ul className="space-y-3 text-slate-600 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                Save hours of quiz preparation with structured AI generation.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                Detect classroom misconceptions immediately before moving to the next lecture topic.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                Adaptive difficulty mode automatically challenges advanced learners while supporting struggling students.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <Zap className="h-6 w-6 text-purple-600" />
              <h3 className="text-2xl font-bold text-slate-900">For Students</h3>
            </div>
            <ul className="space-y-3 text-slate-600 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                Zero-friction entry—join with a room code and display name in seconds.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                Engaging live leaderboards, speed bonuses, and instant answer explanations.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                Mobile-first interface designed for effortless participation on any device.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Zap className="h-4 w-4 text-indigo-600" />
            QuizPulse AI
          </div>
          <p>Live AI Quiz Engine for Classrooms • Built with Next.js, FastAPI & Supabase</p>
          <p>contact@quizpulse-ai.edu</p>
        </div>
      </footer>
    </div>
  );
}
