"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/services/api";
import {
  Sparkles,
  BarChart3,
  BookOpen,
  Radio,
  Users,
  Target,
  Play,
  Loader2,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

interface DashboardStats {
  total_quizzes: number;
  total_sessions: number;
  total_students: number;
  average_accuracy: number;
  recent_quizzes: Array<{
    id: string;
    title: string;
    topic: string;
    difficulty: string;
    created_at: string;
  }>;
  recent_sessions: Array<{
    id: string;
    room_code: string;
    status: string;
    created_at: string;
    quizzes?: { title: string; topic: string };
  }>;
  performance_trend: Array<{
    session: string;
    accuracy: number;
    participants: number;
  }>;
}

export default function TeacherDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<DashboardStats>("/api/analytics/teacher-dashboard")
      .then(setStats)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teacher Overview</h1>
          <p className="text-sm text-slate-500">
            Monitor classroom engagement, recent quizzes, and accuracy trends.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/analytics"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <BarChart3 className="h-4 w-4" />
            View Analytics
          </Link>
          <Link
            href="/dashboard/create"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
          >
            <Sparkles className="h-4 w-4" />
            Create New Quiz
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Quizzes", value: stats?.total_quizzes ?? 0, icon: BookOpen, color: "text-indigo-600 bg-indigo-50" },
          { label: "Classroom Sessions", value: stats?.total_sessions ?? 0, icon: Radio, color: "text-purple-600 bg-purple-50" },
          { label: "Students Participated", value: stats?.total_students ?? 0, icon: Users, color: "text-sky-600 bg-sky-50" },
          { label: "Avg. Student Accuracy", value: `${stats?.average_accuracy ?? 0}%`, icon: Target, color: "text-emerald-600 bg-emerald-50" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{kpi.label}</span>
                <div className={`rounded-xl p-2.5 ${kpi.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Class Accuracy Trend</h2>
        {stats?.performance_trend && stats.performance_trend.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.performance_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="session" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="accuracy"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-slate-500 py-8 text-center">
            Complete your first live classroom session to see class accuracy trends here.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Quizzes</h2>
            <Link href="/dashboard/quizzes" className="text-sm font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </div>
          {stats?.recent_quizzes?.length ? (
            <div className="space-y-3">
              {stats.recent_quizzes.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{q.title}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {q.topic} • {q.difficulty}
                    </p>
                  </div>
                  <Link
                    href="/dashboard/quizzes"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Host
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">
              No quizzes yet. Click &quot;Create New Quiz&quot; to generate one with AI.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Classroom Sessions</h2>
            <Link href="/dashboard/sessions" className="text-sm font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </div>
          {stats?.recent_sessions?.length ? (
            <div className="space-y-3">
              {stats.recent_sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {s.quizzes?.title || "Live Session"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Room: <span className="font-mono font-bold">{s.room_code}</span> •{" "}
                      <span className="capitalize">{s.status}</span>
                    </p>
                  </div>
                  <Link
                    href={
                      s.status === "completed"
                        ? `/dashboard/analytics/${s.id}`
                        : `/dashboard/live/${s.id}`
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {s.status === "completed" ? "Report" : "Open Room"}
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">
              No classroom sessions hosted yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
