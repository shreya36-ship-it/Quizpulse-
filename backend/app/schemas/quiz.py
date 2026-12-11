from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Literal


QuestionType = Literal["mcq", "true_false", "fill_blank"]
DifficultyLevel = Literal["easy", "medium", "hard"]


class QuestionBase(BaseModel):
    question_text: str = Field(..., min_length=5, max_length=1000)
    question_type: QuestionType = "mcq"
    options: List[str] = Field(default_factory=list)
    correct_answer: str = Field(..., min_length=1, max_length=500)
    explanation: str = Field(default="", max_length=1000)
    difficulty: DifficultyLevel = "medium"
    concept_tag: str = Field(default="General", max_length=120)
    order_index: int = 0

    @field_validator("options")
    @classmethod
    def validate_options(cls, v: List[str], info) -> List[str]:
        q_type = info.data.get("question_type", "mcq")
        cleaned = [opt.strip() for opt in v if opt and opt.strip()]
        if q_type == "mcq" and len(cleaned) != 4:
            raise ValueError("Multiple Choice Questions must have exactly 4 non-empty options.")
        if q_type == "true_false":
            return ["True", "False"]
        return cleaned


class QuestionCreate(QuestionBase):
    pass


class QuestionResponse(QuestionBase):
    id: str
    quiz_id: str


class StudentQuestionPublic(BaseModel):
    id: str
    order_index: int
    question_text: str
    question_type: QuestionType
    options: List[str]
    difficulty: DifficultyLevel
    concept_tag: str


class QuizCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    topic: str = Field(..., min_length=2, max_length=200)
    learning_objective: str = Field(default="", max_length=500)
    difficulty: DifficultyLevel = "medium"
    grade_level: str = Field(default="", max_length=100)
    duration_minutes: int = Field(default=15, ge=1, le=180)
    time_per_question: int = Field(default=30, ge=5, le=300)
    randomize_questions: bool = False
    adaptive_mode: bool = False
    is_published: bool = True
    base_points: int = Field(default=100, ge=10, le=1000)
    max_speed_bonus: int = Field(default=50, ge=0, le=500)
    questions: List[QuestionCreate] = Field(..., min_length=1)


class QuizUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    topic: Optional[str] = Field(None, min_length=2, max_length=200)
    learning_objective: Optional[str] = Field(None, max_length=500)
    difficulty: Optional[DifficultyLevel] = None
    grade_level: Optional[str] = None
    duration_minutes: Optional[int] = Field(None, ge=1, le=180)
    time_per_question: Optional[int] = Field(None, ge=5, le=300)
    randomize_questions: Optional[bool] = None
    adaptive_mode: Optional[bool] = None
    is_published: Optional[bool] = None
    base_points: Optional[int] = Field(None, ge=10, le=1000)
    max_speed_bonus: Optional[int] = Field(None, ge=0, le=500)
    questions: Optional[List[QuestionCreate]] = None


class AIGenerateQuizRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=200)
    learning_objective: str = Field(..., min_length=3, max_length=500)
    difficulty: DifficultyLevel = "medium"
    num_questions: int = Field(default=5, ge=1, le=25)
    question_type: QuestionType = "mcq"
    grade_level: Optional[str] = Field(default="", max_length=100)
    additional_instructions: Optional[str] = Field(default="", max_length=500)


class AIGeneratedQuizPayload(BaseModel):
    title: str
    questions: List[QuestionCreate]


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    institution: Optional[str] = Field(None, max_length=150)
