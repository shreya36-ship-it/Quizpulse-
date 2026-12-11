from fastapi import APIRouter, Depends, HTTPException
from supabase import Client
from app.database.supabase_client import get_supabase_admin
from app.utils.auth import get_current_teacher

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/teacher-dashboard")
async def get_teacher_dashboard_stats(
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    tid = teacher["id"]

    quizzes = (
        db.table("quizzes")
        .select("id, title, topic, difficulty, is_published, created_at")
        .eq("teacher_id", tid)
        .order("created_at", desc=True)
        .execute()
    ).data or []

    sessions = (
        db.table("quiz_sessions")
        .select("id, quiz_id, room_code, status, created_at, ended_at, quizzes(title, topic)")
        .eq("teacher_id", tid)
        .order("created_at", desc=True)
        .execute()
    ).data or []

    session_ids = [s["id"] for s in sessions]
    total_students = 0
    avg_accuracy = 0.0
    trend_data = []

    if session_ids:
        parts = (
            db.table("participants")
            .select("id, session_id")
            .in_("session_id", session_ids)
            .execute()
        ).data or []
        total_students = len(parts)

        results = (
            db.table("session_results")
            .select("*")
            .in_("session_id", session_ids)
            .order("created_at", desc=False)
            .execute()
        ).data or []

        if results:
            avg_accuracy = round(
                sum(float(r["average_accuracy"]) for r in results) / len(results), 1
            )
            session_map = {s["id"]: s for s in sessions}
            for r in results[-10:]:
                sess_info = session_map.get(r["session_id"], {})
                label = (sess_info.get("quizzes") or {}).get("title") or sess_info.get("room_code", "Session")
                trend_data.append(
                    {
                        "session": label[:18],
                        "accuracy": float(r["average_accuracy"]),
                        "participants": r["total_participants"],
                    }
                )

    return {
        "total_quizzes": len(quizzes),
        "total_sessions": len(sessions),
        "total_students": total_students,
        "average_accuracy": avg_accuracy,
        "recent_quizzes": quizzes[:5],
        "recent_sessions": sessions[:5],
        "performance_trend": trend_data,
    }


@router.get("/{session_id}")
async def get_session_analytics(
    session_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    session_res = (
        db.table("quiz_sessions")
        .select("*, quizzes(title, topic, difficulty)")
        .eq("id", session_id)
        .eq("teacher_id", teacher["id"])
        .maybe_single()
        .execute()
    )
    if not session_res.data:
        raise HTTPException(status_code=404, detail="Session not found.")
    session = session_res.data

    questions = (
        db.table("questions")
        .select("*")
        .eq("quiz_id", session["quiz_id"])
        .order("order_index")
        .execute()
    ).data or []

    participants = (
        db.table("participants")
        .select("*")
        .eq("session_id", session_id)
        .order("total_score", desc=True)
        .order("total_response_time_ms", desc=False)
        .execute()
    ).data or []

    responses = (
        db.table("responses")
        .select("*")
        .eq("session_id", session_id)
        .execute()
    ).data or []

    insight_res = (
        db.table("ai_insights")
        .select("*")
        .eq("session_id", session_id)
        .maybe_single()
        .execute()
    )

    total_participants = len(participants)
    total_questions = len(questions)
    total_responses = len(responses)
    correct_count = sum(1 for r in responses if r["is_correct"])
    incorrect_count = total_responses - correct_count

    scores = [p["total_score"] for p in participants]
    highest_score = max(scores) if scores else 0
    lowest_score = min(scores) if scores else 0
    avg_accuracy = round((correct_count / total_responses) * 100, 1) if total_responses else 0.0
    avg_response_time_sec = (
        round((sum(r["response_time_ms"] for r in responses) / total_responses) / 1000.0, 2)
        if total_responses
        else 0.0
    )

    expected_responses = total_participants * total_questions
    participation_rate = (
        round((total_responses / expected_responses) * 100, 1) if expected_responses else 0.0
    )

    question_breakdown = []
    for idx, q in enumerate(questions):
        q_resps = [r for r in responses if r["question_id"] == q["id"]]
        q_correct = sum(1 for r in q_resps if r["is_correct"])
        q_acc = round((q_correct / len(q_resps)) * 100, 1) if q_resps else 0.0

        wrong_counts = {}
        for r in q_resps:
            if not r["is_correct"]:
                ans = r["selected_answer"]
                wrong_counts[ans] = wrong_counts.get(ans, 0) + 1

        question_breakdown.append(
            {
                "question_number": f"Q{idx + 1}",
                "question_id": q["id"],
                "question_text": q["question_text"],
                "concept_tag": q["concept_tag"],
                "difficulty": q["difficulty"],
                "correct_answer": q["correct_answer"],
                "attempts": len(q_resps),
                "correct_count": q_correct,
                "accuracy": q_acc,
                "wrong_answer_counts": wrong_counts,
            }
        )

    student_performance = []
    for rank, p in enumerate(participants, start=1):
        acc = (
            round((p["correct_count"] / total_questions) * 100, 1)
            if total_questions
            else 0.0
        )
        student_performance.append(
            {
                "rank": rank,
                "id": p["id"],
                "name": p["display_name"],
                "score": p["total_score"],
                "correct_count": p["correct_count"],
                "answered_count": p["answered_count"],
                "accuracy": acc,
                "avg_time_sec": round((p["total_response_time_ms"] / max(1, p["answered_count"])) / 1000.0, 2),
            }
        )

    return {
        "session_id": session_id,
        "room_code": session["room_code"],
        "status": session["status"],
        "quiz_title": session["quizzes"]["title"],
        "topic": session["quizzes"]["topic"],
        "total_participants": total_participants,
        "total_questions": total_questions,
        "total_responses": total_responses,
        "average_accuracy": avg_accuracy,
        "highest_score": highest_score,
        "lowest_score": lowest_score,
        "average_response_time_sec": avg_response_time_sec,
        "participation_rate": participation_rate,
        "correct_vs_incorrect": [
            {"name": "Correct", "value": correct_count},
            {"name": "Incorrect", "value": incorrect_count},
        ],
        "question_breakdown": question_breakdown,
        "student_performance": student_performance,
        "ai_insights": insight_res.data if insight_res else None,
    }
