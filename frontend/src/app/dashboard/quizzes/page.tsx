"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/services/api";
import { Quiz } from "@/types";
import {
  Play,
  Copy,
  Trash2,
  Plus,
  Loader2,
  Clock,
  HelpCircle,
} from "lucide-react";

export default function MyQuizzesPage() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadQuizzes = () => {
    setLoading(true);
    apiRequest<Quiz[]>("/api/quizzes")
      .then(setQuizzes)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQuizzes();
  }, []);

  const handleStartLive = async (quizId: string) => {
    setStartingId(quizId);
    setError("");
    try {
      const session = await apiRequest<{ id: string }>("/api/sessions", {
        method: "POST",
        body: JSON.stringify({ quiz_id: quizId }),
      });
      router.push(`/dashboard/live/${session.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not start live session.");
      setStartingId(null);
    }
  };

  const handleDuplicate = async (quizId: string) => {
    try {
      await apiRequest(`/api/quizzes/${quizId}/duplicate`, { method: "POST" });
      loadQuizzes();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to duplicate quiz.");
    }
  };

  const handleDelete = async (quizId: string) => {
    if (!confirm("Delete this quiz permanently?")) return;
    try {
      await apiRequest(`/api/quizzes/${quizId}`, { method: "DELETE" });
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete quiz.");
    }
  };

  const handleTogglePublish = async (quiz: Quiz) => {
    try {
      await apiRequest(`/api/quizzes/${quiz.id}`, {
        method: "PUT",
        body: JSON.stringify({ is_published: !quiz.is_published }),
      });
      loadQuizzes();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update publish status.");
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Quiz Library</h1>
          <p className="text-sm text-slate-500">Manage, duplicate, or launch live classroom rooms.</p>
        </div>
        <Link
          href="/dashboard/create"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Quiz
        </Link>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-600 font-medium">You haven&apos;t created any quizzes yet.</p>
          <Link
            href="/dashboard/create"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Create Your First AI Quiz
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
                    {quiz.difficulty}
                  </span>
                  <button
                    onClick={() => handleTogglePublish(quiz)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      quiz.is_published
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {quiz.is_published ? "Published" : "Draft"}
                  </button>
                </div>

                <h3 className="text-lg font-bold text-slate-900">{quiz.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{quiz.topic}</p>

                <div className="mt-4 flex items-center gap-4 text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <HelpCircle className="h-3.5 w-3.5" />
                    {quiz.question_count ?? 0} Qs
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {quiz.time_per_question}s / Q
                  </span>
                  {quiz.adaptive_mode && (
                    <span className="rounded bg-purple-50 px-2 py-0.5 font-semibold text-purple-700">
                      Adaptive
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 pt-4 border-t border-slate-100">
                <button
                  onClick={() => handleStartLive(quiz.id)}
                  disabled={startingId === quiz.id}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {startingId === quiz.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  Start Live Quiz
                </button>
                <button
                  onClick={() => handleDuplicate(quiz.id)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  title="Duplicate"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(quiz.id)}
                  className="rounded-xl border border-slate-200 p-2 text-rose-600 hover:bg-rose-50"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
