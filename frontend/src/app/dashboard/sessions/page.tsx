"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/services/api";
import { Loader2, Radio, BarChart3 } from "lucide-react";

interface SessionItem {
  id: string;
  room_code: string;
  status: string;
  created_at: string;
  quizzes?: { title: string; topic: string; difficulty: string };
}

export default function SessionsHistoryPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<SessionItem[]>("/api/sessions/teacher/list")
      .then(setSessions)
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Classroom Sessions</h1>
        <p className="text-sm text-slate-500">Rejoin active rooms or inspect completed session analytics.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3.5">Quiz</th>
              <th className="px-6 py-3.5">Room Code</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-6 py-4">
                  <p className="font-semibold text-slate-900">{s.quizzes?.title || "Quiz"}</p>
                  <p className="text-xs text-slate-500">{s.quizzes?.topic}</p>
                </td>
                <td className="px-6 py-4 font-mono font-bold text-indigo-600">{s.room_code}</td>
                <td className="px-6 py-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                      s.status === "completed"
                        ? "bg-slate-100 text-slate-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {s.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  {s.status === "completed" ? (
                    <Link
                      href={`/dashboard/analytics/${s.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      View Analytics
                    </Link>
                  ) : (
                    <Link
                      href={`/dashboard/live/${s.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Radio className="h-3.5 w-3.5" />
                      Control Room
                    </Link>
                  )}
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                  No classroom sessions found. Start a live quiz from &quot;My Quizzes&quot;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
