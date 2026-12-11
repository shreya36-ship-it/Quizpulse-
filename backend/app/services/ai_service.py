import json
import logging
import re
from typing import List, Dict, Any
from pydantic import ValidationError
from app.config.settings import settings
from app.schemas.quiz import (
    AIGenerateQuizRequest,
    AIGeneratedQuizPayload,
    QuestionCreate,
)

logger = logging.getLogger("quizpulse.ai")


def _extract_json_block(raw_text: str) -> dict:
    text = raw_text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return json.loads(text)


async def _call_llm_json(system_prompt: str, user_prompt: str) -> dict:
    if settings.GEMINI_API_KEY:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                response_mime_type="application/json",
                temperature=0.4,
            ),
        )
        return _extract_json_block(response.text)

    if settings.ANTHROPIC_API_KEY:
        import anthropic

        client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        msg = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=4096,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
            temperature=0.4,
        )
        text_content = "".join(
            block.text for block in msg.content if hasattr(block, "text")
        )
        return _extract_json_block(text_content)

    raise RuntimeError(
        "No AI API key configured. Set GEMINI_API_KEY or ANTHROPIC_API_KEY in backend/.env."
    )


def _validate_and_deduplicate_questions(
    raw_questions: List[Dict[str, Any]], default_difficulty: str
) -> List[QuestionCreate]:
    valid_questions: List[QuestionCreate] = []
    seen_texts = set()

    for idx, item in enumerate(raw_questions):
        try:
            q_type = item.get("question_type", "mcq")
            options = item.get("options", [])
            correct = str(item.get("correct_answer", "")).strip()

            if q_type == "true_false":
                options = ["True", "False"]
                if correct.lower() in ["true", "t", "1"]:
                    correct = "True"
                elif correct.lower() in ["false", "f", "0"]:
                    correct = "False"

            if q_type == "mcq" and correct not in options:
                matched = next(
                    (opt for opt in options if opt.strip().lower() == correct.lower()),
                    None,
                )
                if matched:
                    correct = matched
                else:
                    logger.warning(f"Rejecting malformed MCQ {idx}: correct answer not in options")
                    continue

            q = QuestionCreate(
                question_text=str(item.get("question_text", "")).strip(),
                question_type=q_type,
                options=options,
                correct_answer=correct,
                explanation=str(item.get("explanation", "")).strip(),
                difficulty=item.get("difficulty", default_difficulty),
                concept_tag=str(item.get("concept_tag", "Core Concept")).strip() or "Core Concept",
                order_index=len(valid_questions),
            )

            normalized_key = re.sub(r"\W+", "", q.question_text.lower())
            if normalized_key in seen_texts:
                continue

            seen_texts.add(normalized_key)
            valid_questions.append(q)
        except (ValidationError, Exception) as err:
            logger.warning(f"Rejected invalid AI question at index {idx}: {err}")
            continue

    return valid_questions


async def generate_quiz_with_ai(req: AIGenerateQuizRequest) -> AIGeneratedQuizPayload:
    system_prompt = (
        "You are an expert curriculum designer and assessment specialist. "
        "Generate high-quality, unambiguous classroom quiz questions in strict JSON format. "
        "Every question must test conceptual understanding rather than trivia."
    )

    type_instructions = {
        "mcq": 'Each question must have "question_type": "mcq", an array "options" with EXACTLY 4 distinct strings, and "correct_answer" matching one of those 4 strings verbatim.',
        "true_false": 'Each question must have "question_type": "true_false", "options": ["True", "False"], and "correct_answer" as either "True" or "False".',
        "fill_blank": 'Each question must have "question_type": "fill_blank" with "_____" in question_text, "options": [], and "correct_answer" as the concise missing word or short phrase.',
    }[req.question_type]

    user_prompt = (
        f"Create a classroom quiz with the following parameters:\n"
        f"- Topic: {req.topic}\n"
        f"- Learning Objective: {req.learning_objective}\n"
        f"- Difficulty Level: {req.difficulty}\n"
        f"- Number of Questions: {req.num_questions}\n"
        f"- Question Type: {req.question_type}\n"
        f"- Target Grade/Level: {req.grade_level or 'General'}\n"
        f"- Additional Instructions: {req.additional_instructions or 'None'}\n\n"
        f"Format Rules:\n{type_instructions}\n\n"
        'Return ONLY a JSON object with keys "title" and "questions" (each item having '
        '"question_text", "question_type", "options", "correct_answer", "explanation", "difficulty", "concept_tag").'
    )

    raw_json = await _call_llm_json(system_prompt, user_prompt)
    title = str(raw_json.get("title") or f"{req.topic} Quiz").strip()
    raw_questions = raw_json.get("questions", [])
    validated = _validate_and_deduplicate_questions(raw_questions, req.difficulty)

    if not validated:
        raise ValueError("AI failed to produce valid questions. Please refine your prompt and try again.")

    return AIGeneratedQuizPayload(title=title, questions=validated)


async def generate_quiz_from_study_text(
    extracted_text: str,
    topic: str,
    difficulty: str = "medium",
    num_questions: int = 5,
    question_type: str = "mcq",
) -> AIGeneratedQuizPayload:
    system_prompt = (
        "You are an expert educator creating assessments strictly grounded in the provided study material. "
        "Do not invent facts outside the text. Return strict JSON."
    )

    truncated_text = extracted_text[:18000]
    user_prompt = (
        f"Based ONLY on the following study material, generate {num_questions} {difficulty}-level "
        f'questions of type "{question_type}" on the topic "{topic}".\n\n'
        f"Study Material:\n{truncated_text}\n\n"
        'Return ONLY a JSON object with keys "title" and "questions" (each item having '
        '"question_text", "question_type", "options", "correct_answer", "explanation", "difficulty", "concept_tag").'
    )
    raw_json = await _call_llm_json(system_prompt, user_prompt)
    title = str(raw_json.get("title") or f"{topic} (From PDF)").strip()
    validated = _validate_and_deduplicate_questions(raw_json.get("questions", []), difficulty)
    if not validated:
        raise ValueError("Could not generate valid questions from the uploaded PDF content.")
    return AIGeneratedQuizPayload(title=title, questions=validated)


async def generate_learning_insights_with_ai(
    quiz_title: str,
    topic: str,
    analytics_payload: Dict[str, Any],
) -> Dict[str, Any]:
    system_prompt = (
        "You are an educational data scientist analyzing real classroom quiz results. "
        "Base your findings strictly on the observed response statistics provided. "
        "Clearly distinguish observed performance metrics from pedagogical hypotheses about misconceptions. "
        "Never fabricate student names or numbers."
    )

    user_prompt = (
        f"Analyze the completed classroom quiz session below and return a JSON report.\n"
        f"Quiz Title: {quiz_title}\nTopic: {topic}\n"
        f"Observed Session Metrics:\n{json.dumps(analytics_payload, indent=2)}\n\n"
        'Return ONLY a JSON object with keys: "class_accuracy", "weak_concepts", "strong_concepts", '
        '"common_mistakes", "misconceptions", "revision_topics", "recommended_questions", "teaching_recommendations".'
    )
    return await _call_llm_json(system_prompt, user_prompt)
