"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/services/api";
import { Loader2 } from "lucide-react";

export default function AnalyticsIndexRedirect() {
  const router = useRouter();

  useEffect(() => {
    apiRequest<Array<{ id: string }>>("/api/sessions/teacher/list")
      .then((sessions) => {
        if (sessions.length > 0) {
          router.replace(`/dashboard/analytics/${sessions[0].id}`);
        } else {
          router.replace("/dashboard/sessions");
        }
      })
      .catch(() => router.replace("/dashboard"));
  }, [router]);

  return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
    </div>
  );
}
