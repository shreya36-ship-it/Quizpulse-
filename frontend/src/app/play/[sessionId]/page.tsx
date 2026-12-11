"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiRequest } from "@/services/api";
import { supabase } from "@/lib/supabase";
import { Participant, SessionStateResponse } from "@/types";
import { CheckCircle2, Clock, Trophy, Loader2, Send } from "lucide-react";

export default function StudentPlayPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router = useRouter();

  const [participant, setParticipant] = useState<{ id: string; display_name: string } | null>(null);
  const [state, setState] = useState<SessionStateResponse | null>(null);
  const [leaderboard, setLeaderboard] = useState<Participant[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);

  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [submittedQIds, setSubmittedQIds] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const raw = sessionStorage.getItem(`qp_participant_${sessionId}`);
    if (!raw) {
      router.replace("/join");
      return;
    }
    setParticipant(JSON.parse(raw));
  }, [sessionId, router]);

  const fetchState = useCallback(async () => {
    if (!participant) return;
    try {
      const [sData, pData] = await Promise.all([
        apiRequest<SessionStateResponse>(
          `/api/sessions/${sessionId}?participant_id=${participant.id}`,
          {},
          false
        ),
        apiRequest<Participant[]>(`/api/sessions/${sessionId}/participants`, {}, false),
      ]);
      setState(sData);
      setLeaderboard(pData);
      setTimeLeft(sData.remaining_seconds);
    } catch (err) {
      console.error(err);
    }
  }, [sessionId, participant]);

  useEffect(() => {
    if (!participant) return;
    fetchState();

    const channel = supabase
      .channel(`student-room-${sessionId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "quiz_sessions", filter: `id=eq.${sessionId}` },
        () => fetchState()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "participants", filter: `session_id=eq.${sessionId}` },
        () => fetchState()
      )
      .subscribe();

    const poll = setInterval(fetchState, 3500);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
    };
  }, [sessionId, participant, fetchState]);

  useEffect(() => {
    setSelectedAnswer("");
    setSubmitError("");
  }, [state?.current_question?.id]);

  useEffect(() => {
    if (state?.session.status !== "active") return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [state?.session.status, state?.session.current_question_index]);

  const handleSubmit = async (answerValue: string) => {
    if (!participant || !state?.current_question?.id) return;
    const qId = state.current_question.id;
    if (submittedQIds[qId]) return;

    setSubmitting(true);
    setSubmitError("");
    setSelectedAnswer(answerValue);

    try {
      await apiRequest(
        `/api/sessions/${sessionId}/answers`,
        {
          method: "POST",
          body: JSON.stringify({
            participant_id: participant.id,
            question_id: qId,
            selected_answer: answerValue,
          }),
        },
        false
      );
      setSubmittedQIds((prev) => ({ ...prev, [qId]: true }));
      await fetchState();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Could not submit answer.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!participant || !state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const { session, current_question } = state;
  const me = leaderboard.find((p) => p.id === participant.id);

  if (session.status === "waiting") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-4">
          <span className="rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-bold text-indigo-700">
            ROOM {session.room_code}
          </span>
          <h1 className="text-2xl font-bold text-slate-900">{session.quiz_title}</h1>
          <p className="text-slate-600">
            You&apos;re in, <span className="font-bold text-slate-900">{participant.display_name}</span>!
          </p>
          <div className="flex items-center justify-center gap-2 pt-4 text-sm text-indigo-600 font-medium">
            <Loader2 className="h-4 w-4 animate-spin" />
            Waiting for your teacher to start the quiz...
          </div>
        </div>
      </div>
    );
  }

  if (session.status === "completed") {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
          <div className="text-center">
            <Trophy className="mx-auto h-12 w-12 text-amber-500" />
            <h1 className="mt-3 text-2xl font-bold text-slate-900">Quiz Completed!</h1>
            <p className="text-sm text-slate-500">{session.quiz_title}</p>
          </div>

          {me && (
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-indigo-50 p-4 text-center">
              <div>
                <p className="text-xs text-indigo-700 font-medium">Your Rank</p>
                <p className="text-xl font-extrabold text-indigo-900">#{me.rank}</p>
              </div>
              <div>
                <p className="text-xs text-indigo-700 font-medium">Total Score</p>
                <p className="text-xl font-extrabold text-indigo-900">{me.total_score}</p>
              </div>
              <div>
                <p className="text-xs text-indigo-700 font-medium">Correct</p>
                <p className="text-xl font-extrabold text-indigo-900">
                  {me.correct_count}/{session.total_questions}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-sm font-bold uppercase text-slate-500">Top Leaderboard</h2>
            {leaderboard.slice(0, 10).map((p) => (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-sm ${
                  p.id === participant.id
                    ? "bg-indigo-600 text-white font-bold"
                    : "bg-slate-50 text-slate-800"
                }`}
              >
                <span>
                  #{p.rank} {p.display_name}
                </span>
                <span className="font-mono">{p.total_score} pts</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const alreadySubmitted = current_question?.id ? submittedQIds[current_question.id] : false;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Question {session.current_question_index + 1} / {session.total_questions}
            </p>
            <p className="text-sm font-bold text-slate-900">{participant.display_name}</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-indigo-50 px-3 py-1.5 font-mono text-sm font-bold text-indigo-700">
              {me?.total_score ?? 0} pts
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-mono text-sm font-bold text-white ${
                timeLeft <= 5 ? "bg-rose-600" : "bg-slate-900"
              }`}
            >
              <Clock className="h-4 w-4" />
              {timeLeft}s
            </span>
          </div>
        </div>

        {session.status === "paused" && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-center text-sm font-semibold text-amber-800">
            Quiz paused by teacher. Stand by...
          </div>
        )}

        {current_question && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {current_question.question_text}
            </h2>

            {submitError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
                {submitError}
              </div>
            )}

            {alreadySubmitted ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-2">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <p className="text-lg font-bold text-emerald-900">Answer Submitted!</p>
                <p className="text-sm text-emerald-700">
                  Waiting for the teacher to reveal results or advance to the next question.
                </p>
              </div>
            ) : timeLeft === 0 ? (
              <div className="rounded-2xl bg-slate-100 p-6 text-center text-slate-700 font-semibold">
                Time expired! Waiting for next question...
              </div>
            ) : current_question.question_type === "fill_blank" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (selectedAnswer.trim()) handleSubmit(selectedAnswer);
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  value={selectedAnswer}
                  onChange={(e) => setSelectedAnswer(e.target.value)}
                  placeholder="Type your answer here..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3.5 text-base focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting || session.status === "paused"}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-base font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Submit Answer
                </button>
              </form>
            ) : (
              <div className="grid gap-3">
                {current_question.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={submitting || session.status === "paused"}
                    onClick={() => handleSubmit(opt)}
                    className="w-full rounded-xl border-2 border-slate-200 bg-white p-4 text-left text-base font-semibold text-slate-800 hover:border-indigo-600 hover:bg-indigo-50/50 active:scale-[0.99] transition disabled:opacity-50"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {session.reveal_answers && current_question.correct_answer && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 space-y-1">
                <p className="text-sm font-bold text-indigo-900">
                  Correct Answer: {current_question.correct_answer}
                </p>
                {current_question.explanation && (
                  <p className="text-xs text-indigo-800">{current_question.explanation}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
