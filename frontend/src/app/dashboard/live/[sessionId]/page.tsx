"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { apiRequest } from "@/services/api";
import { supabase } from "@/lib/supabase";
import { Participant, SessionStateResponse } from "@/types";
import {
  Users,
  Play,
  SkipForward,
  Pause,
  Square,
  Eye,
  Trophy,
  Clock,
  Loader2,
} from "lucide-react";

export default function LiveTeacherControlPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router = useRouter();

  const [state, setState] = useState<SessionStateResponse | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [sData, pData] = await Promise.all([
        apiRequest<SessionStateResponse>(`/api/sessions/${sessionId}`),
        apiRequest<Participant[]>(`/api/sessions/${sessionId}/participants`, {}, false),
      ]);
      setState(sData);
      setParticipants(pData);
      setTimeLeft(sData.remaining_seconds);
    } catch (err) {
      console.error(err);
    }
  }, [sessionId]);

  useEffect(() => {
    refreshData();

    const channel = supabase
      .channel(`teacher-room-${sessionId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "participants", filter: `session_id=eq.${sessionId}` },
        () => refreshData()
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "responses", filter: `session_id=eq.${sessionId}` },
        () => refreshData()
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "quiz_sessions", filter: `id=eq.${sessionId}` },
        () => refreshData()
      )
      .subscribe();

    const poll = setInterval(refreshData, 4000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
    };
  }, [sessionId, refreshData]);

  useEffect(() => {
    if (state?.session.status !== "active") return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [state?.session.status, state?.session.current_question_index]);

  const triggerAction = async (endpoint: string, redirectOnEnd = false) => {
    setBusy(true);
    try {
      await apiRequest(`/api/sessions/${sessionId}/${endpoint}`, { method: "POST" });
      if (redirectOnEnd) {
        router.push(`/dashboard/analytics/${sessionId}`);
      } else {
        await refreshData();
      }
    } finally {
      setBusy(false);
    }
  };

  if (!state) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const { session, current_question, submitted_count, answer_distribution } = state;
  const joinUrl = `${origin}/join?code=${session.room_code}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase text-indigo-700">
            {session.status}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{session.quiz_title}</h1>
          <p className="text-sm text-slate-500">
            Join at <span className="font-semibold text-slate-800">{origin}/join</span>
          </p>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase text-slate-500">Room Code</p>
            <p className="font-mono text-4xl font-extrabold tracking-widest text-indigo-600">
              {session.room_code}
            </p>
          </div>
          {origin && (
            <div className="rounded-xl border border-slate-200 bg-white p-2">
              <QRCodeSVG value={joinUrl} size={84} />
            </div>
          )}
        </div>
      </div>

      {session.status === "waiting" ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-700">
            <Users className="h-4 w-4" />
            {participants.length} Students Connected
          </div>

          <div className="flex flex-wrap justify-center gap-2.5 max-w-2xl mx-auto">
            {participants.map((p) => (
              <span
                key={p.id}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800"
              >
                {p.display_name}
              </span>
            ))}
            {participants.length === 0 && (
              <p className="text-sm text-slate-500">
                Waiting for students to scan the QR code or enter room code {session.room_code}...
              </p>
            )}
          </div>

          <button
            onClick={() => triggerAction("start")}
            disabled={busy || participants.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-md hover:bg-indigo-700 disabled:opacity-50"
          >
            <Play className="h-5 w-5" />
            Start Live Quiz ({session.total_questions} Questions)
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-indigo-600">
                  Question {session.current_question_index + 1} of {session.total_questions}
                </span>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-slate-600">
                    Submissions: {submitted_count} / {participants.length}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 font-mono text-sm font-bold text-white">
                    <Clock className="h-4 w-4 text-amber-400" />
                    {timeLeft}s
                  </span>
                </div>
              </div>

              {current_question && (
                <>
                  <h2 className="text-xl font-bold text-slate-900">
                    {current_question.question_text}
                  </h2>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(current_question.options.length > 0
                      ? current_question.options
                      : [current_question.correct_answer || ""]
                    ).map((opt, i) => {
                      const count = answer_distribution[opt] || 0;
                      const isCorrect = opt === current_question.correct_answer;
                      return (
                        <div
                          key={i}
                          className={`rounded-xl border p-4 flex items-center justify-between ${
                            session.reveal_answers && isCorrect
                              ? "border-emerald-500 bg-emerald-50 font-semibold"
                              : "border-slate-200 bg-slate-50"
                          }`}
                        >
                          <span className="text-sm text-slate-800">{opt}</span>
                          <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 border border-slate-200">
                            {count} votes
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  onClick={() => triggerAction("pause")}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pause className="h-4 w-4" />
                  {session.status === "paused" ? "Resume" : "Pause"}
                </button>

                {!session.reveal_answers && (
                  <button
                    onClick={() => triggerAction("reveal")}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
                  >
                    <Eye className="h-4 w-4" />
                    Reveal Answer
                  </button>
                )}

                <button
                  onClick={() =>
                    triggerAction(
                      "next-question",
                      session.current_question_index + 1 >= session.total_questions
                    )
                  }
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <SkipForward className="h-4 w-4" />
                  {session.current_question_index + 1 >= session.total_questions
                    ? "Finish & View Report"
                    : "Next Question"}
                </button>

                <button
                  onClick={() => triggerAction("end", true)}
                  disabled={busy}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  <Square className="h-4 w-4" />
                  End Session
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-slate-900">Live Leaderboard</h2>
            </div>

            <div className="space-y-2.5">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-100"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                      {p.rank}
                    </span>
                    <span className="text-sm font-semibold text-slate-800">{p.display_name}</span>
                  </div>
                  <span className="font-mono text-sm font-bold text-indigo-600">
                    {p.total_score} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
