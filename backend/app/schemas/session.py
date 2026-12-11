from pydantic import BaseModel, Field
from typing import List, Optional, Literal


SessionStatus = Literal["waiting", "active", "paused", "completed"]


class SessionCreate(BaseModel):
    quiz_id: str
    adaptive_mode: Optional[bool] = None


class StudentJoinRequest(BaseModel):
    room_code: str = Field(..., min_length=4, max_length=8)
    display_name: str = Field(..., min_length=1, max_length=40)


class AnswerSubmitRequest(BaseModel):
    participant_id: str
    question_id: str
    selected_answer: str = Field(..., min_length=1, max_length=500)


class InsightsGenerateRequest(BaseModel):
    session_id: str


class RevisionQuestionsRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=200)
    weak_concepts: List[str] = Field(..., min_length=1)
    num_questions: int = Field(default=3, ge=1, le=10)
    difficulty: Literal["easy", "medium", "hard"] = "medium"
