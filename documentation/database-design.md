# Database Schema & RLS Design

## Tables
1. `profiles` (1:1 with `auth.users`)
2. `classrooms` (N:1 with `profiles`)
3. `quizzes` (N:1 with `profiles`)
4. `questions` (N:1 with `quizzes`)
5. `quiz_sessions` (N:1 with `quizzes` & `profiles`)
6. `participants` (N:1 with `quiz_sessions`)
7. `responses` (N:1 with `quiz_sessions`, `participants`, `questions`)
8. `session_results` (1:1 with `quiz_sessions`)
9. `ai_insights` (1:1 with `quiz_sessions`)
