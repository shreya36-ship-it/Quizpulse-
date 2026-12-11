"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { apiRequest } from "@/services/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { Sparkles, Loader2, AlertTriangle, CheckCircle2, BookOpen } from "lucide-react";

interface SessionAnalytics {
  session_id: string;
  room_code: string;
  quiz_title: string;
  topic: string;
  total_participants: number;
  total_questions: number;
  average_accuracy: number;
  highest_score: number;
  lowest_score: number;
  average_response_time_sec: number;
  participation_rate: number;
  correct_vs_incorrect: Array<{ name: string; value: number }>;
  question_breakdown: Array<{
    question_number: string;
    question_text: string;
    concept_tag: string;
    accuracy: number;
    correct_answer: string;
  }>;
  student_performance: Array<{
    rank: number;
    name: string;
    score: number;
    correct_count: number;
    accuracy: number;
    avg_time_sec: number;
  }>;
  ai_insights: {
    class_accuracy: number;
    weak_concepts: string[];
    strong_concepts: string[];
    misconceptions: string[];
    revision_topics: string[];
    teaching_recommendations: string;
    recommended_questions: Array<{
      question_text: string;
      options: string[];
      correct_answer: string;
      concept_tag: string;
    }>;
  } | null;
}

const PIE_COLORS = ["#10b981", "#f43f5e"];

export default function SessionAnalyticsPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [data, setData] = useState<SessionAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(() => {
    apiRequest<SessionAnalytics>(`/api/analytics/${sessionId}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleGenerateInsights = async () => {
    setGeneratingAI(true);
    setError("");
    try {
      await apiRequest("/api/ai/generate-insights", {
        method: "POST",
        body: JSON.stringify({ session_id: sessionId }),
      });
      loadAnalytics();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate AI insights.");
    } finally {
      setGeneratingAI(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!data) {
    return <div className="text-rose-600">{error || "Analytics not available."}</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{data.quiz_title} – Analytics</h1>
          <p className="text-sm text-slate-500">
            Room {data.room_code} • Topic: {data.topic}
          </p>
        </div>

        <button
          onClick={handleGenerateInsights}
          disabled={generatingAI}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
        >
          {generatingAI ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {data.ai_insights ? "Regenerate AI Learning Insights" : "Generate AI Learning Insights"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Participants", value: data.total_participants },
          { label: "Avg. Accuracy", value: `${data.average_accuracy}%` },
          { label: "Highest Score", value: data.highest_score },
          { label: "Avg. Response Time", value: `${data.average_response_time_sec}s` },
          { label: "Participation", value: `${data.participation_rate}%` },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Question-Wise Accuracy (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.question_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="question_number" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="accuracy" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Correct vs Incorrect</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.correct_vs_incorrect}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {data.correct_vs_incorrect.map((_entry, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {data.ai_insights && (
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/60 to-white p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-6 w-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">AI Pedagogical Learning Report</h2>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 bg-white rounded-xl p-4 border border-slate-200">
            {data.ai_insights.teaching_recommendations}
          </p>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl bg-white p-5 border border-rose-100">
              <h3 className="flex items-center gap-2 font-bold text-rose-700 text-sm mb-3">
                <AlertTriangle className="h-4 w-4" />
                Weak Concepts & Revision Priorities
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {data.ai_insights.weak_concepts.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-white p-5 border border-emerald-100">
              <h3 className="flex items-center gap-2 font-bold text-emerald-700 text-sm mb-3">
                <CheckCircle2 className="h-4 w-4" />
                Well-Understood Concepts
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {data.ai_insights.strong_concepts.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          {data.ai_insights.recommended_questions?.length > 0 && (
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                Recommended Follow-Up Practice Questions
              </h3>
              {data.ai_insights.recommended_questions.map((rq, i) => (
                <div key={i} className="rounded-xl bg-white p-4 border border-slate-200 text-sm">
                  <p className="font-semibold text-slate-900">{rq.question_text}</p>
                  <p className="mt-1 text-xs text-emerald-700 font-medium">
                    Correct Answer: {rq.correct_answer} ({rq.concept_tag})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">Student-Wise Performance</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">Rank</th>
              <th className="px-6 py-3">Student</th>
              <th className="px-6 py-3">Score</th>
              <th className="px-6 py-3">Accuracy</th>
              <th className="px-6 py-3">Avg. Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.student_performance.map((s) => (
              <tr key={s.rank}>
                <td className="px-6 py-3.5 font-bold text-indigo-600">#{s.rank}</td>
                <td className="px-6 py-3.5 font-medium text-slate-900">{s.name}</td>
                <td className="px-6 py-3.5 font-mono font-bold">{s.score}</td>
                <td className="px-6 py-3.5">{s.accuracy}%</td>
                <td className="px-6 py-3.5">{s.avg_time_sec}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
