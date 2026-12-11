import logging
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from supabase import Client
from app.database.supabase_client import get_supabase_admin
from app.utils.auth import get_current_teacher
from app.schemas.quiz import AIGenerateQuizRequest
from app.schemas.session import InsightsGenerateRequest, RevisionQuestionsRequest
from app.services.ai_service import (
    generate_quiz_with_ai,
    generate_quiz_from_study_text,
    generate_learning_insights_with_ai,
)
from app.services.pdf_service import extract_text_from_pdf
from app.api.analytics import get_session_analytics

logger = logging.getLogger("quizpulse.ai_api")
router = APIRouter(prefix="/api/ai", tags=["AI Engine"])


@router.post("/generate-quiz")
async def generate_quiz(
    payload: AIGenerateQuizRequest,
    teacher: dict = Depends(get_current_teacher),
):
    try:
        generated = await generate_quiz_with_ai(payload)
        return generated.model_dump()
    except ValueError as ve:
        raise HTTPException(status_code=422, detail=str(ve))
    except RuntimeError as re_err:
        raise HTTPException(status_code=503, detail=str(re_err))
    except Exception as exc:
        logger.error(f"AI Quiz Generation failed: {exc}")
        raise HTTPException(status_code=500, detail="AI quiz generation encountered an error.")


@router.post("/generate-quiz-from-pdf")
async def generate_quiz_from_pdf(
    file: UploadFile = File(...),
    topic: str = Form(...),
    difficulty: str = Form("medium"),
    num_questions: int = Form(5),
    question_type: str = Form("mcq"),
    teacher: dict = Depends(get_current_teacher),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF (.pdf) files are accepted.")

    try:
        content = await file.read()
        extracted_text = extract_text_from_pdf(content)
        generated = await generate_quiz_from_study_text(
            extracted_text=extracted_text,
            topic=topic,
            difficulty=difficulty,
            num_questions=min(max(1, num_questions), 20),
            question_type=question_type,
        )
        return generated.model_dump()
    except ValueError as ve:
        raise HTTPException(status_code=422, detail=str(ve))
    except RuntimeError as re_err:
        raise HTTPException(status_code=503, detail=str(re_err))
    except Exception as exc:
        logger.error(f"PDF-to-Quiz failed: {exc}")
        raise HTTPException(status_code=500, detail="Failed to process PDF and generate quiz.")


@router.post("/generate-insights")
async def generate_insights(
    payload: InsightsGenerateRequest,
    teacher: dict = Depends(get_current_teacher),
    db: Client = Depends(get_supabase_admin),
):
    analytics = await get_session_analytics(payload.session_id, teacher, db)
    if analytics["total_responses"] == 0:
        raise HTTPException(
            status_code=400,
            detail="Cannot generate AI insights for a session with zero student responses.",
        )

    try:
        report = await generate_learning_insights_with_ai(
            quiz_title=analytics["quiz_title"],
            topic=analytics["topic"],
            analytics_payload=analytics,
        )

        insight_row = {
            "session_id": payload.session_id,
            "class_accuracy": analytics["average_accuracy"],
            "weak_concepts": report.get("weak_concepts", []),
            "strong_concepts": report.get("strong_concepts", []),
            "common_mistakes": report.get("common_mistakes", []),
            "misconceptions": report.get("misconceptions", []),
            "revision_topics": report.get("revision_topics", []),
            "recommended_questions": report.get("recommended_questions", []),
            "teaching_recommendations": report.get("teaching_recommendations", ""),
            "full_report": report,
        }

        saved = (
            db.table("ai_insights")
            .upsert(insight_row, on_conflict="session_id")
            .execute()
        )
        return saved.data[0] if saved.data else insight_row
    except Exception as exc:
        logger.error(f"AI Insights generation failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Failed to generate AI learning insights: {exc}")


@router.post("/generate-revision-questions")
async def generate_revision_questions(
    payload: RevisionQuestionsRequest,
    teacher: dict = Depends(get_current_teacher),
):
    req = AIGenerateQuizRequest(
        topic=payload.topic,
        learning_objective=f"Remediate student misconceptions in: {', '.join(payload.weak_concepts)}",
        difficulty=payload.difficulty,
        num_questions=payload.num_questions,
        question_type="mcq",
        additional_instructions="Focus specifically on clarifying common student mistakes in these weak concepts.",
    )
    generated = await generate_quiz_with_ai(req)
    return generated.model_dump()
