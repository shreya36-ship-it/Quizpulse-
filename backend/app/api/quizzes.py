import logging
from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client
from app.database.supabase_client import get_supabase_admin
from app.utils.auth import get_current_teacher
from app.schemas.quiz import QuizCreate, QuizUpdate

logger = logging.getLogger("quizpulse.quizzes")
router = APIRouter(prefix="/api/quizzes", tags=["Quizzes"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_quiz(
    payload: QuizCreate,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    quiz_data = payload.model_dump(exclude={"questions"})
    quiz_data["teacher_id"] = teacher["id"]

    quiz_res = db.table("quizzes").insert(quiz_data).execute()
    if not quiz_res.data:
        raise HTTPException(status_code=500, detail="Failed to create quiz.")

    quiz = quiz_res.data[0]
    questions_rows = []
    for idx, q in enumerate(payload.questions):
        row = q.model_dump()
        row["quiz_id"] = quiz["id"]
        row["order_index"] = idx
        questions_rows.append(row)

    q_res = db.table("questions").insert(questions_rows).execute()
    quiz["questions"] = q_res.data or []
    return quiz


@router.get("")
async def list_quizzes(
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    res = (
        db.table("quizzes")
        .select("*, questions(id)")
        .eq("teacher_id", teacher["id"])
        .order("created_at", desc=True)
        .execute()
    )
    quizzes = res.data or []
    for q in quizzes:
        q["question_count"] = len(q.get("questions") or [])
        q.pop("questions", None)
    return quizzes


@router.get("/{quiz_id}")
async def get_quiz(
    quiz_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    quiz_res = (
        db.table("quizzes")
        .select("*")
        .eq("id", quiz_id)
        .eq("teacher_id", teacher["id"])
        .maybe_single()
        .execute()
    )
    if not quiz_res.data:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    q_res = (
        db.table("questions")
        .select("*")
        .eq("quiz_id", quiz_id)
        .order("order_index")
        .execute()
    )
    quiz = quiz_res.data
    quiz["questions"] = q_res.data or []
    return quiz


@router.put("/{quiz_id}")
async def update_quiz(
    quiz_id: str,
    payload: QuizUpdate,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    existing = (
        db.table("quizzes")
        .select("id")
        .eq("id", quiz_id)
        .eq("teacher_id", teacher["id"])
        .maybe_single()
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    updates = {
        k: v
        for k, v in payload.model_dump(exclude={"questions"}).items()
        if v is not None
    }
    if updates:
        db.table("quizzes").update(updates).eq("id", quiz_id).execute()

    if payload.questions is not None:
        db.table("questions").delete().eq("quiz_id", quiz_id).execute()
        new_rows = []
        for idx, q in enumerate(payload.questions):
            row = q.model_dump()
            row["quiz_id"] = quiz_id
            row["order_index"] = idx
            new_rows.append(row)
        if new_rows:
            db.table("questions").insert(new_rows).execute()

    return await get_quiz(quiz_id, teacher, db)


@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quiz(
    quiz_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    res = (
        db.table("quizzes")
        .delete()
        .eq("id", quiz_id)
        .eq("teacher_id", teacher["id"])
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Quiz not found.")
    return None


@router.post("/{quiz_id}/duplicate", status_code=status.HTTP_201_CREATED)
async def duplicate_quiz(
    quiz_id: str,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    original = await get_quiz(quiz_id, teacher, db)
    copy_payload = QuizCreate(
        title=f"{original['title']} (Copy)",
        topic=original["topic"],
        learning_objective=original.get("learning_objective", ""),
        difficulty=original["difficulty"],
        grade_level=original.get("grade_level", ""),
        duration_minutes=original["duration_minutes"],
        time_per_question=original["time_per_question"],
        randomize_questions=original["randomize_questions"],
        adaptive_mode=original.get("adaptive_mode", False),
        is_published=False,
        base_points=original.get("base_points", 100),
        max_speed_bonus=original.get("max_speed_bonus", 50),
        questions=original["questions"],
    )
    return await create_quiz(copy_payload, teacher, db)
