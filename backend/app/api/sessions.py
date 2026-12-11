import random
import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client
from app.database.supabase_client import get_supabase_admin
from app.utils.auth import get_current_teacher, get_optional_teacher
from app.schemas.session import SessionCreate, StudentJoinRequest, AnswerSubmitRequest
from app.services.scoring_service import (
    calculate_answer_score,
    compute_elapsed_ms,
    update_adaptive_difficulty,
)

logger = logging.getLogger("quizpulse.sessions")
router = APIRouter(prefix="/api/sessions", tags=["Live Sessions"])


def _generate_room_code(db: Client) -> str:
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(15):
        code = "".join(random.choices(chars, k=6))
        existing = (
            db.table("quiz_sessions")
            .select("id")
            .eq("room_code", code)
            .in_("status", ["waiting", "active", "paused"])
            .execute()
        )
        if not existing.data:
            return code
    raise RuntimeError("Could not allocate a unique room code.")


def _sanitize_question_for_student(q: dict) -> dict:
    return {
        "id": q["id"],
        "order_index": q["order_index"],
        "question_text": q["question_text"],
        "question_type": q["question_type"],
        "options": q["options"],
        "difficulty": q["difficulty"],
        "concept_tag": q["concept_tag"],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_session(
    payload: SessionCreate,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    quiz_res = (
        db.table("quizzes")
        .select("*")
        .eq("id", payload.quiz_id)
        .eq("teacher_id", teacher["id"])
        .maybe_single()
        .execute()
    )
    if not quiz_res.data:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    quiz = quiz_res.data
    q_res = (
        db.table("questions")
        .select("id, order_index")
        .eq("quiz_id", quiz["id"])
        .order("order_index")
        .execute()
    )
    questions = q_res.data or []
    if not questions:
        raise HTTPException(status_code=400, detail="Cannot host a quiz with zero questions.")

    question_ids = [q["id"] for q in questions]
    if quiz.get("randomize_questions"):
        random.shuffle(question_ids)

    room_code = _generate_room_code(db)
    adaptive = (
        payload.adaptive_mode
        if payload.adaptive_mode is not None
        else quiz.get("adaptive_mode", False)
    )

    session_row = {
        "quiz_id": quiz["id"],
        "teacher_id": teacher["id"],
        "room_code": room_code,
        "status": "waiting",
        "current_question_index": -1,
        "question_order": question_ids,
        "reveal_answers": False,
        "adaptive_mode": adaptive,
    }

    created = db.table("quiz_sessions").insert(session_row).execute()
    if not created.data:
        raise HTTPException(status_code=500, detail="Failed to create live session.")
    return created.data[0]


@router.get("/teacher/list")
async def list_teacher_sessions(
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    res = (
        db.table("quiz_sessions")
        .select("*, quizzes(title, topic, difficulty)")
        .eq("teacher_id", teacher["id"])
        .order("created_at", desc=True)
        .execute()
    )
    return res.data or []


@router.get("/code/{room_code}")
async def lookup_session_by_code(
    room_code: str,
    db: Client = Depends(get_supabase_admin),
):
    clean_code = room_code.strip().upper()
    res = (
        db.table("quiz_sessions")
        .select("id, quiz_id, room_code, status, adaptive_mode, quizzes(title, topic)")
        .eq("room_code", clean_code)
        .maybe_single()
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Invalid room code. Check with your teacher.")
    if res.data["status"] == "completed":
        raise HTTPException(status_code=410, detail="This quiz session has already ended.")
    return res.data


@router.post("/join")
async def join_session(
    payload: StudentJoinRequest,
    db: Client = Depends(get_supabase_admin),
):
    clean_code = payload.room_code.strip().upper()
    clean_name = " ".join(payload.display_name.strip().split())

    session_res = (
        db.table("quiz_sessions")
        .select("*, quizzes(title, topic, time_per_question)")
        .eq("room_code", clean_code)
        .maybe_single()
        .execute()
    )
    if not session_res.data:
        raise HTTPException(status_code=404, detail="Room code not found.")

    session = session_res.data
    if session["status"] == "completed":
        raise HTTPException(status_code=410, detail="This session has already ended.")

    existing = (
        db.table("participants")
        .select("id, display_name")
        .eq("session_id", session["id"])
        .ilike("display_name", clean_name)
        .execute()
    )
    final_name = clean_name
    if existing.data:
        suffix = random.randint(10, 99)
        final_name = f"{clean_name} #{suffix}"

    participant_res = (
        db.table("participants")
        .insert(
            {
                "session_id": session["id"],
                "display_name": final_name,
                "is_connected": True,
            }
        )
        .execute()
    )
    if not participant_res.data:
        raise HTTPException(status_code=500, detail="Failed to join classroom session.")

    return {
        "participant": participant_res.data[0],
        "session": {
            "id": session["id"],
            "room_code": session["room_code"],
            "status": session["status"],
            "quiz_title": session["quizzes"]["title"],
            "time_per_question": session["quizzes"]["time_per_question"],
        },
    }


@router.get("/{session_id}")
async def get_session_state(
    session_id: str,
    participant_id: str | None = None,
    teacher: dict | None = Depends(get_optional_teacher),
    db: Client = Depends(get_supabase_admin),
):
    session_res = (
        db.table("quiz_sessions")
        .select("*, quizzes(title, topic, difficulty, time_per_question, base_points, max_speed_bonus)")
        .eq("id", session_id)
        .maybe_single()
        .execute()
    )
    if not session_res.data:
        raise HTTPException(status_code=404, detail="Session not found.")

    session = session_res.data
    is_host = bool(teacher and teacher["id"] == session["teacher_id"])

    q_res = (
        db.table("questions")
        .select("*")
        .eq("quiz_id", session["quiz_id"])
        .order("order_index")
        .execute()
    )
    all_questions = {q["id"]: q for q in (q_res.data or [])}
    ordered_ids = session.get("question_order") or list(all_questions.keys())

    current_question = None
    idx = session["current_question_index"]

    if session["status"] in ("active", "paused") and 0 <= idx < len(ordered_ids):
        target_qid = ordered_ids[idx]

        if session.get("adaptive_mode") and participant_id and not is_host:
            part_res = (
                db.table("participants")
                .select("current_difficulty")
                .eq("id", participant_id)
                .maybe_single()
                .execute()
            )
            answered_res = (
                db.table("responses")
                .select("question_id")
                .eq("session_id", session_id)
                .eq("participant_id", participant_id)
                .execute()
            )
            answered_ids = {r["question_id"] for r in (answered_res.data or [])}
            target_diff = (part_res.data or {}).get("current_difficulty", "medium")
            unanswered = [q for qid, q in all_questions.items() if qid not in answered_ids]
            matching = [q for q in unanswered if q["difficulty"] == target_diff]
            chosen = matching[0] if matching else (unanswered[0] if unanswered else all_questions.get(target_qid))
            if chosen:
                target_qid = chosen["id"]

        raw_q = all_questions.get(target_qid)
        if raw_q:
            if is_host or session.get("reveal_answers"):
                current_question = raw_q
            else:
                current_question = _sanitize_question_for_student(raw_q)

    time_per_q = session["quizzes"]["time_per_question"]
    remaining_seconds = time_per_q
    if session["status"] == "active" and session.get("question_started_at"):
        elapsed_sec = compute_elapsed_ms(session["question_started_at"]) / 1000.0
        remaining_seconds = max(0, round(time_per_q - elapsed_sec))

    answer_distribution = {}
    submitted_count = 0
    if current_question:
        resp_res = (
            db.table("responses")
            .select("selected_answer, is_correct")
            .eq("session_id", session_id)
            .eq("question_id", current_question["id"])
            .execute()
        )
        resps = resp_res.data or []
        submitted_count = len(resps)
        if is_host or session.get("reveal_answers"):
            for r in resps:
                ans = r["selected_answer"]
                answer_distribution[ans] = answer_distribution.get(ans, 0) + 1

    return {
        "session": {
            "id": session["id"],
            "quiz_id": session["quiz_id"],
            "room_code": session["room_code"],
            "status": session["status"],
            "current_question_index": idx,
            "total_questions": len(ordered_ids),
            "question_started_at": session.get("question_started_at"),
            "reveal_answers": session.get("reveal_answers", False),
            "adaptive_mode": session.get("adaptive_mode", False),
            "quiz_title": session["quizzes"]["title"],
            "topic": session["quizzes"]["topic"],
            "time_per_question": time_per_q,
        },
        "current_question": current_question,
        "remaining_seconds": remaining_seconds,
        "submitted_count": submitted_count,
        "answer_distribution": answer_distribution,
    }


@router.post("/{session_id}/start")
async def start_session(
    session_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    res = (
        db.table("quiz_sessions")
        .update(
            {
                "status": "active",
                "current_question_index": 0,
                "question_started_at": now_iso,
                "started_at": now_iso,
                "reveal_answers": False,
            }
        )
        .eq("id", session_id)
        .eq("teacher_id", teacher["id"])
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Session not found.")
    return res.data[0]


@router.post("/{session_id}/pause")
async def toggle_pause_session(
    session_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    existing = (
        db.table("quiz_sessions")
        .select("*")
        .eq("id", session_id)
        .eq("teacher_id", teacher["id"])
        .maybe_single()
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Session not found.")

    curr_status = existing.data["status"]
    if curr_status == "active":
        updates = {"status": "paused"}
    elif curr_status == "paused":
        updates = {
            "status": "active",
            "question_started_at": datetime.now(timezone.utc).isoformat(),
        }
    else:
        raise HTTPException(status_code=400, detail="Can only pause/resume an active session.")

    res = db.table("quiz_sessions").update(updates).eq("id", session_id).execute()
    return res.data[0]


@router.post("/{session_id}/reveal")
async def reveal_current_answer(
    session_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    res = (
        db.table("quiz_sessions")
        .update({"reveal_answers": True})
        .eq("id", session_id)
        .eq("teacher_id", teacher["id"])
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Session not found.")
    return res.data[0]


@router.post("/{session_id}/next-question")
async def next_question(
    session_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    existing = (
        db.table("quiz_sessions")
        .select("*")
        .eq("id", session_id)
        .eq("teacher_id", teacher["id"])
        .maybe_single()
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Session not found.")

    session = existing.data
    total_q = len(session.get("question_order") or [])
    next_idx = session["current_question_index"] + 1

    if next_idx >= total_q:
        return await end_session(session_id, teacher, db)

    now_iso = datetime.now(timezone.utc).isoformat()
    res = (
        db.table("quiz_sessions")
        .update(
            {
                "status": "active",
                "current_question_index": next_idx,
                "question_started_at": now_iso,
                "reveal_answers": False,
            }
        )
        .eq("id", session_id)
        .execute()
    )
    return res.data[0]


@router.post("/{session_id}/end")
async def end_session(
    session_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    session_res = (
        db.table("quiz_sessions")
        .select("*")
        .eq("id", session_id)
        .eq("teacher_id", teacher["id"])
        .maybe_single()
        .execute()
    )
    if not session_res.data:
        raise HTTPException(status_code=404, detail="Session not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        db.table("quiz_sessions")
        .update(
            {
                "status": "completed",
                "reveal_answers": True,
                "ended_at": now_iso,
            }
        )
        .eq("id", session_id)
        .execute()
    )

    parts = (
        db.table("participants")
        .select("*")
        .eq("session_id", session_id)
        .execute()
    ).data or []
    resps = (
        db.table("responses")
        .select("*")
        .eq("session_id", session_id)
        .execute()
    ).data or []

    total_participants = len(parts)
    total_questions = len(session_res.data.get("question_order") or [])
    scores = [p["total_score"] for p in parts]
    highest_score = max(scores) if scores else 0
    lowest_score = min(scores) if scores else 0
    correct_resps = sum(1 for r in resps if r["is_correct"])
    avg_accuracy = round((correct_resps / len(resps)) * 100, 2) if resps else 0.0
    avg_time_ms = (
        round(sum(r["response_time_ms"] for r in resps) / len(resps)) if resps else 0
    )

    result_row = {
        "session_id": session_id,
        "total_participants": total_participants,
        "total_questions": total_questions,
        "average_accuracy": avg_accuracy,
        "highest_score": highest_score,
        "lowest_score": lowest_score,
        "average_response_time_ms": avg_time_ms,
    }
    db.table("session_results").upsert(result_row, on_conflict="session_id").execute()

    return updated.data[0]


@router.get("/{session_id}/participants")
async def get_participants_leaderboard(
    session_id: str,
    db: Client = Depends(get_supabase_admin),
):
    res = (
        db.table("participants")
        .select("id, display_name, total_score, correct_count, answered_count, total_response_time_ms, current_difficulty, is_connected")
        .eq("session_id", session_id)
        .order("total_score", desc=True)
        .order("total_response_time_ms", desc=False)
        .execute()
    )
    participants = res.data or []
    for rank, p in enumerate(participants, start=1):
        p["rank"] = rank
    return participants


@router.post("/{session_id}/answers")
async def submit_answer(
    session_id: str,
    payload: AnswerSubmitRequest,
    db: Client = Depends(get_supabase_admin),
):
    session_res = (
        db.table("quiz_sessions")
        .select("*, quizzes(time_per_question, base_points, max_speed_bonus)")
        .eq("id", session_id)
        .maybe_single()
        .execute()
    )
    if not session_res.data:
        raise HTTPException(status_code=404, detail="Session not found.")

    session = session_res.data
    if session["status"] != "active":
        raise HTTPException(status_code=400, detail="Session is not currently accepting answers.")

    if session.get("reveal_answers"):
        raise HTTPException(status_code=400, detail="Question is already closed.")

    part_res = (
        db.table("participants")
        .select("*")
        .eq("id", payload.participant_id)
        .eq("session_id", session_id)
        .maybe_single()
        .execute()
    )
    if not part_res.data:
        raise HTTPException(status_code=403, detail="Participant not registered in this session.")
    participant = part_res.data

    dup = (
        db.table("responses")
        .select("id")
        .eq("session_id", session_id)
        .eq("participant_id", payload.participant_id)
        .eq("question_id", payload.question_id)
        .execute()
    )
    if dup.data:
        raise HTTPException(status_code=409, detail="You have already submitted an answer for this question.")

    time_limit_sec = session["quizzes"]["time_per_question"]
    elapsed_ms = compute_elapsed_ms(session["question_started_at"])
    if elapsed_ms > (time_limit_sec + 2) * 1000:
        raise HTTPException(status_code=408, detail="Time expired for this question.")

    q_res = (
        db.table("questions")
        .select("*")
        .eq("id", payload.question_id)
        .eq("quiz_id", session["quiz_id"])
        .maybe_single()
        .execute()
    )
    if not q_res.data:
        raise HTTPException(status_code=404, detail="Question not found.")
    question = q_res.data

    is_correct = (
        payload.selected_answer.strip().lower()
        == question["correct_answer"].strip().lower()
    )
    points = calculate_answer_score(
        is_correct=is_correct,
        response_time_ms=elapsed_ms,
        time_limit_seconds=time_limit_sec,
        base_points=session["quizzes"].get("base_points", 100),
        max_speed_bonus=session["quizzes"].get("max_speed_bonus", 50),
    )

    db.table("responses").insert(
        {
            "session_id": session_id,
            "participant_id": payload.participant_id,
            "question_id": payload.question_id,
            "selected_answer": payload.selected_answer.strip(),
            "is_correct": is_correct,
            "points_awarded": points,
            "response_time_ms": elapsed_ms,
        }
    ).execute()

    new_diff, new_streak = update_adaptive_difficulty(
        participant.get("current_difficulty", "medium"),
        participant.get("streak", 0),
        is_correct,
    )

    db.table("participants").update(
        {
            "total_score": participant["total_score"] + points,
            "correct_count": participant["correct_count"] + (1 if is_correct else 0),
            "answered_count": participant["answered_count"] + 1,
            "total_response_time_ms": participant["total_response_time_ms"] + elapsed_ms,
            "current_difficulty": new_diff,
            "streak": new_streak,
        }
    ).eq("id", participant["id"]).execute()

    return {
        "submitted": True,
        "points_awarded": points,
        "response_time_ms": elapsed_ms,
    }
