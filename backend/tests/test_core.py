from fastapi.testclient import TestClient
from app.main import app
from app.services.scoring_service import calculate_answer_score, update_adaptive_difficulty
from app.services.ai_service import _validate_and_deduplicate_questions

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_unauthorized_quizzes_blocked():
    response = client.get("/api/quizzes")
    assert response.status_code == 401


def test_scoring_calculation():
    assert calculate_answer_score(False, 1000, 30, 100, 50) == 0
    assert calculate_answer_score(True, 0, 30, 100, 50) == 150
    assert calculate_answer_score(True, 15000, 30, 100, 50) == 125
    assert calculate_answer_score(True, 30000, 30, 100, 50) == 100


def test_adaptive_difficulty_progression():
    diff, streak = update_adaptive_difficulty("medium", 0, True)
    assert diff == "medium" and streak == 1
    diff, streak = update_adaptive_difficulty(diff, streak, True)
    assert diff == "hard" and streak == 0

    diff, streak = update_adaptive_difficulty("medium", 0, False)
    assert diff == "medium" and streak == -1
    diff, streak = update_adaptive_difficulty(diff, streak, False)
    assert diff == "easy" and streak == 0


def test_ai_question_validation_and_deduplication():
    raw = [
        {
            "question_text": "What is TCP?",
            "question_type": "mcq",
            "options": ["Transport protocol", "Routing table", "DNS record", "MAC address"],
            "correct_answer": "Transport protocol",
            "explanation": "TCP operates at Layer 4.",
            "difficulty": "easy",
            "concept_tag": "Networking",
        },
        {
            "question_text": "What is TCP?",
            "question_type": "mcq",
            "options": ["Transport protocol", "Routing table", "DNS record", "MAC address"],
            "correct_answer": "Transport protocol",
            "explanation": "Duplicate.",
            "difficulty": "easy",
            "concept_tag": "Networking",
        },
        {
            "question_text": "Invalid MCQ?",
            "question_type": "mcq",
            "options": ["Only one", "Only two"],
            "correct_answer": "Only one",
            "explanation": "Bad.",
            "difficulty": "easy",
            "concept_tag": "Networking",
        },
    ]
    validated = _validate_and_deduplicate_questions(raw, "medium")
    assert len(validated) == 1
    assert validated[0].question_text == "What is TCP?"
