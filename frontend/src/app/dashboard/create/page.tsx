"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, apiUploadForm } from "@/services/api";
import { Question, QuestionType, DifficultyLevel } from "@/types";
import {
  Sparkles,
  FileText,
  Plus,
  Trash2,
  Save,
  Loader2,
  Eye,
} from "lucide-react";

export default function CreateQuizPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"topic" | "pdf">("topic");

  const [topic, setTopic] = useState("");
  const [learningObjective, setLearningObjective] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("medium");
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionType, setQuestionType] = useState<QuestionType>("mcq");
  const [gradeLevel, setGradeLevel] = useState("");
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [title, setTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [timePerQuestion, setTimePerQuestion] = useState(30);
  const [randomizeQuestions, setRandomizeQuestions] = useState(false);
  const [adaptiveMode, setAdaptiveMode] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setGenerating(true);

    try {
      if (mode === "topic") {
        const res = await apiRequest<{ title: string; questions: Question[] }>(
          "/api/ai/generate-quiz",
          {
            method: "POST",
            body: JSON.stringify({
              topic,
              learning_objective: learningObjective,
              difficulty,
              num_questions: numQuestions,
              question_type: questionType,
              grade_level: gradeLevel,
              additional_instructions: additionalInstructions,
            }),
          }
        );
        setTitle(res.title);
        setQuestions(res.questions);
      } else {
        if (!pdfFile) {
          throw new Error("Please select a PDF study file to upload.");
        }
        const formData = new FormData();
        formData.append("file", pdfFile);
        formData.append("topic", topic || pdfFile.name.replace(/\.pdf$/i, ""));
        formData.append("difficulty", difficulty);
        formData.append("num_questions", String(numQuestions));
        formData.append("question_type", questionType);

        const res = await apiUploadForm<{ title: string; questions: Question[] }>(
          "/api/ai/generate-quiz-from-pdf",
          formData
        );
        setTitle(res.title);
        setQuestions(res.questions);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const updateQuestionField = (idx: number, field: keyof Question, value: unknown) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, [field]: value } : q))
    );
  };

  const updateOption = (qIdx: number, optIdx: number, val: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = val;
        return { ...q, options: nextOpts };
      })
    );
  };

  const addBlankQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        order_index: prev.length,
        question_text: "",
        question_type: "mcq",
        options: ["Option A", "Option B", "Option C", "Option D"],
        correct_answer: "Option A",
        explanation: "",
        difficulty,
        concept_tag: topic || "General",
      },
    ]);
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveQuiz = async () => {
    setError("");
    if (!title.trim()) {
      setError("Please enter a quiz title.");
      return;
    }
    if (questions.length === 0) {
      setError("Add or generate at least one question before saving.");
      return;
    }

    setSaving(true);
    try {
      await apiRequest("/api/quizzes", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          topic: topic.trim() || title.trim(),
          learning_objective: learningObjective.trim(),
          difficulty,
          grade_level: gradeLevel.trim(),
          duration_minutes: durationMinutes,
          time_per_question: timePerQuestion,
          randomize_questions: randomizeQuestions,
          adaptive_mode: adaptiveMode,
          is_published: true,
          questions: questions.map((q, i) => ({ ...q, order_index: i })),
        }),
      });
      router.push("/dashboard/quizzes");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save quiz.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Quiz Generator & Studio</h1>
        <p className="text-sm text-slate-500">
          Generate structured questions from a learning objective or lecture PDF, then customize before saving.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setMode("topic")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === "topic" ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Generate from Topic
        </button>
        <button
          type="button"
          onClick={() => setMode("pdf")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === "pdf" ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <FileText className="h-4 w-4" />
          PDF-to-Quiz
        </button>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Topic / Subject *</label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Computer Networks - TCP & Routing"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          {mode === "topic" ? (
            <div>
              <label className="block text-sm font-medium text-slate-700">Learning Objective *</label>
              <input
                type="text"
                required
                value={learningObjective}
                onChange={(e) => setLearningObjective(e.target.value)}
                placeholder="e.g., Explain three-way handshake and congestion control"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-slate-700">Upload Lecture PDF (Max 10MB) *</label>
              <input
                type="file"
                accept=".pdf"
                required
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-indigo-700"
              />
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Question Type</label>
            <select
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value as QuestionType)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
            >
              <option value="mcq">Multiple Choice (4 Options)</option>
              <option value="true_false">True / False</option>
              <option value="fill_blank">Fill in the Blanks</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Number of Questions</label>
            <input
              type="number"
              min={1}
              max={20}
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Grade / Level (Optional)</label>
            <input
              type="text"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              placeholder="e.g., Undergraduate CS"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        {mode === "topic" && (
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Additional Instructions (Optional)
            </label>
            <input
              type="text"
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="e.g., Include scenario-based troubleshooting questions"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={addBlankQuestion}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Add Manual Question
          </button>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {generating ? "Generating with AI..." : "Generate Questions"}
          </button>
        </div>
      </form>

      {questions.length > 0 && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Quiz Settings</h2>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">Quiz Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Total Duration (mins)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Seconds Per Question</label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={timePerQuestion}
                  onChange={(e) => setTimePerQuestion(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-sm">
              <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={randomizeQuestions}
                  onChange={(e) => setRandomizeQuestions(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Randomize Question Order
              </label>

              <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adaptiveMode}
                  onChange={(e) => setAdaptiveMode(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Enable Adaptive Difficulty Mode
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Review & Edit Questions ({questions.length})
              </h2>
              <button
                type="button"
                onClick={() => setPreviewOpen(!previewOpen)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-4 w-4" />
                {previewOpen ? "Exit Preview" : "Preview Quiz"}
              </button>
            </div>

            {questions.map((q, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                      Q{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={q.concept_tag}
                      onChange={(e) => updateQuestionField(idx, "concept_tag", e.target.value)}
                      placeholder="Concept tag"
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeQuestion(idx)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Delete Question"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {previewOpen ? (
                  <div className="space-y-3">
                    <p className="font-semibold text-slate-900">{q.question_text}</p>
                    {q.options.length > 0 && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => (
                          <div
                            key={oIdx}
                            className={`rounded-xl border px-3.5 py-2 text-sm ${
                              opt === q.correct_answer
                                ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900"
                                : "border-slate-200 text-slate-700"
                            }`}
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-slate-500">
                      <span className="font-semibold text-emerald-700">Answer:</span> {q.correct_answer} — {q.explanation}
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase">
                        Question Text
                      </label>
                      <textarea
                        rows={2}
                        value={q.question_text}
                        onChange={(e) => updateQuestionField(idx, "question_text", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>

                    {q.question_type !== "fill_blank" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx}>
                            <label className="block text-xs text-slate-500">
                              Option {oIdx + 1}
                            </label>
                            <input
                              type="text"
                              value={opt}
                              disabled={q.question_type === "true_false"}
                              onChange={(e) => updateOption(idx, oIdx, e.target.value)}
                              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-emerald-700 uppercase">
                          Correct Answer
                        </label>
                        {q.question_type !== "fill_blank" ? (
                          <select
                            value={q.correct_answer}
                            onChange={(e) => updateQuestionField(idx, "correct_answer", e.target.value)}
                            className="mt-1 w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-sm"
                          >
                            {q.options.map((opt, oIdx) => (
                              <option key={oIdx} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={q.correct_answer || ""}
                            onChange={(e) => updateQuestionField(idx, "correct_answer", e.target.value)}
                            className="mt-1 w-full rounded-xl border border-emerald-300 px-3 py-2 text-sm"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase">
                          Explanation
                        </label>
                        <input
                          type="text"
                          value={q.explanation || ""}
                          onChange={(e) => updateQuestionField(idx, "explanation", e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleSaveQuiz}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Quiz to Library
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
