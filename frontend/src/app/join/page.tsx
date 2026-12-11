"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/services/api";
import { Zap, Loader2 } from "lucide-react";

function JoinQuizForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [roomCode, setRoomCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const codeParam = searchParams.get("code");
    if (codeParam) {
      setRoomCode(codeParam.toUpperCase());
    }
  }, [searchParams]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await apiRequest<{
        participant: { id: string; display_name: string };
        session: { id: string; room_code: string };
      }>(
        "/api/sessions/join",
        {
          method: "POST",
          body: JSON.stringify({
            room_code: roomCode.trim().toUpperCase(),
            display_name: displayName.trim(),
          }),
        },
        false
      );

      sessionStorage.setItem(
        `qp_participant_${res.session.id}`,
        JSON.stringify(res.participant)
      );
      router.push(`/play/${res.session.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not join room.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <Link href="/" className="flex items-center justify-center gap-2 mb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white">
          <Zap className="h-5 w-5" />
        </div>
        <span className="text-xl font-bold text-slate-900">QuizPulse AI</span>
      </Link>

      <h1 className="text-2xl font-bold text-center text-slate-900">Join Live Classroom</h1>
      <p className="mt-1 text-center text-sm text-slate-500">
        No account needed—enter your teacher&apos;s room code
      </p>

      {error && (
        <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleJoin} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">Room Code</label>
          <input
            type="text"
            required
            maxLength={8}
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder="e.g., X7K9P2"
            className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-2xl font-bold tracking-widest uppercase focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Your Name</label>
          <input
            type="text"
            required
            maxLength={40}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Enter your display name"
            className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition"
        >
          {loading && <Loader2 className="h-5 w-5 animate-spin" />}
          Enter Classroom
        </button>
      </form>
    </div>
  );
}

export default function JoinQuizPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <Suspense fallback={<Loader2 className="h-8 w-8 animate-spin text-indigo-600" />}>
        <JoinQuizForm />
      </Suspense>
    </div>
  );
}
