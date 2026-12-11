export type QuestionType = "mcq" | "true_false" | "fill_blank";
export type DifficultyLevel = "easy" | "medium" | "hard";

export interface Question {
  id?: string;
  quiz_id?: string;
  order_index: number;
  question_text: string;
  question_type: QuestionType;
  options: string[];
  correct_answer?: string;
  explanation?: string;
  difficulty: DifficultyLevel;
  concept_tag: string;
}

export interface Quiz {
  id: string;
  teacher_id: string;
  title: string;
  topic: string;
  learning_objective: string;
  difficulty: DifficultyLevel;
  grade_level: string;
  duration_minutes: number;
  time_per_question: number;
  randomize_questions: boolean;
  adaptive_mode: boolean;
  is_published: boolean;
  base_points: number;
  max_speed_bonus: number;
  question_count?: number;
  questions?: Question[];
  created_at: string;
}

export interface Participant {
  id: string;
  display_name: string;
  total_score: number;
  correct_count: number;
  answered_count: number;
  total_response_time_ms: number;
  current_difficulty: DifficultyLevel;
  is_connected: boolean;
  rank?: number;
}

export interface LiveSessionInfo {
  id: string;
  quiz_id: string;
  room_code: string;
  status: "waiting" | "active" | "paused" | "completed";
  current_question_index: number;
  total_questions: number;
  question_started_at: string | null;
  reveal_answers: boolean;
  adaptive_mode: boolean;
  quiz_title: string;
  topic: string;
  time_per_question: number;
}

export interface SessionStateResponse {
  session: LiveSessionInfo;
  current_question: Question | null;
  remaining_seconds: number;
  submitted_count: number;
  answer_distribution: Record<string, number>;
}
