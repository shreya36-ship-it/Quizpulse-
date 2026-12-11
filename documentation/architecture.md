# System Architecture – QuizPulse AI

## 1. Security & Authority Model
- **Server-Authoritative Quiz State:** All question progression, countdown validation (`question_started_at` + `time_per_question`), answer verification, and score calculation occur strictly inside the FastAPI backend using the Supabase Service Role key.
- **Zero Answer Leakage:** The `questions` table contains `correct_answer` and `explanation`, protected by Row Level Security (RLS) so unauthenticated students can never query them directly from the browser. During a live session, students only receive sanitized question payloads (`id`, `question_text`, `question_type`, `options`, `difficulty`, `concept_tag`).
- **Real-Time Synchronization:** FastAPI updates live classroom state in PostgreSQL, and Supabase Realtime streams changes immediately to the teacher console and student devices.

## 2. Scoring Engine
- Base points for a correct answer: `100` (configurable per quiz/session).
- Speed bonus: up to `50` points scaled linearly by remaining time ratio:
  `bonus = round(max_speed_bonus * max(0, (time_limit - response_time) / time_limit))`
- Tie-breaking: Ranked first by `total_score DESC`, then by `total_response_time_ms ASC`.

## 3. Adaptive Difficulty Engine
When `adaptive_mode` is enabled on a session:
- Each student tracks `current_difficulty` (`easy` -> `medium` -> `hard`) and `streak`.
- 2 consecutive correct answers promote difficulty one tier up.
- 2 consecutive incorrect answers demote difficulty one tier down.
