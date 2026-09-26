import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";

import { generateQuiz, saveQuizResult } from "../services/api";
import AppLayout from "../components/AppLayout";
import { Alert, Button, PageHeader, ProgressBar } from "../components/ui";
import Input, { Field } from "../components/ui/Input";

const Quiz = () => {
  const [topic, setTopic] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);

  const [quiz, setQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async (e) => {
    e.preventDefault();

    if (!topic.trim()) {
      setError("Please enter a topic.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setQuiz(null);
      setAnswers({});
      setCurrentQuestion(0);
      setSubmitted(false);

      const data = await generateQuiz(topic.trim(), Number(numQuestions));

      setQuiz(data);
    } catch (error) {
      setError(error.message || "Failed to generate quiz. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const selectAnswer = (answerIndex) => {
    if (submitted) return;

    setAnswers((previous) => ({
      ...previous,
      [currentQuestion]: answerIndex,
    }));
  };

  const nextQuestion = () => {
    if (!quiz) return;
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion((previous) => previous + 1);
    }
  };

  const previousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion((previous) => previous - 1);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;

    const finalScore = calculateScore();
    setSubmitted(true);

    try {
      await saveQuizResult(topic.trim(), finalScore, quiz.questions.length);
    } catch (error) {
      console.error("Failed to save quiz result:", error);
    }
  };

  const restartQuiz = () => {
    setQuiz(null);
    setAnswers({});
    setCurrentQuestion(0);
    setSubmitted(false);
    setError("");
  };

  const calculateScore = () => {
    if (!quiz) return 0;

    return quiz.questions.reduce((score, question, index) => {
      return score + (answers[index] === question.correct_answer ? 1 : 0);
    }, 0);
  };

  const score = calculateScore();

  return (
    <AppLayout>
      <PageHeader
        title="Smart Quiz"
        description="Generate a topic-specific quiz and get instant, explained results."
        icon={ClipboardCheck}
      />

      {!quiz && (
        <QuizSetup
          topic={topic}
          setTopic={setTopic}
          numQuestions={numQuestions}
          setNumQuestions={setNumQuestions}
          handleGenerate={handleGenerate}
          loading={loading}
          error={error}
        />
      )}

      {quiz && !submitted && (
        <QuizQuestion
          quiz={quiz}
          currentQuestion={currentQuestion}
          answers={answers}
          selectAnswer={selectAnswer}
          previousQuestion={previousQuestion}
          nextQuestion={nextQuestion}
          handleSubmitQuiz={handleSubmitQuiz}
        />
      )}

      {quiz && submitted && (
        <QuizResults
          quiz={quiz}
          score={score}
          answers={answers}
          restartQuiz={restartQuiz}
          topic={topic}
        />
      )}
    </AppLayout>
  );
};

/* ================= Setup ================= */

const QuizSetup = ({
  topic,
  setTopic,
  numQuestions,
  setNumQuestions,
  handleGenerate,
  loading,
  error,
}) => {
  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7">
        <form onSubmit={handleGenerate} className="space-y-5">
          <Field label="What do you want to practice?" htmlFor="topic">
            <Input
              id="topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Attention Mechanism"
            />
          </Field>

          <div>
            <p className="mb-2.5 text-sm font-medium text-[var(--color-text-secondary)]">
              Number of questions
            </p>

            <div className="grid grid-cols-4 gap-2.5">
              {[5, 10, 15, 20].map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => setNumQuestions(number)}
                  className={`rounded-[var(--radius-md)] border px-4 py-2.5 text-sm font-medium transition-colors ${
                    numQuestions === number
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-muted)] text-[var(--color-primary)]"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text)]"
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          <Button
            type="submit"
            loading={loading}
            iconRight={!loading ? ArrowRight : undefined}
            className="w-full"
          >
            {loading ? "Generating quiz..." : "Generate quiz"}
          </Button>
        </form>
      </div>
    </div>
  );
};

/* ================= Question ================= */

const QuizQuestion = ({
  quiz,
  currentQuestion,
  answers,
  selectAnswer,
  previousQuestion,
  nextQuestion,
  handleSubmitQuiz,
}) => {
  const question = quiz.questions[currentQuestion];
  const totalQuestions = quiz.questions.length;
  const progress = ((currentQuestion + 1) / totalQuestions) * 100;
  const isLast = currentQuestion === totalQuestions - 1;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-sm">
        <p className="font-medium text-[var(--color-primary)]">
          Question {currentQuestion + 1}
          <span className="text-[var(--color-text-faint)]">
            {" "}
            / {totalQuestions}
          </span>
        </p>

        <span className="text-xs text-[var(--color-text-faint)]">
          {Math.round(progress)}% complete
        </span>
      </div>

      <ProgressBar value={progress} className="mb-6" />

      <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7">
        <h2 className="mb-6 text-lg font-semibold leading-8 text-[var(--color-text)]">
          {question.question}
        </h2>

        <div className="space-y-2.5">
          {question.options.map((option, index) => {
            const selected = answers[currentQuestion] === index;

            return (
              <button
                key={index}
                onClick={() => selectAnswer(index)}
                className={`group flex w-full items-center gap-3.5 rounded-[var(--radius-lg)] border p-3.5 text-left transition-colors ${
                  selected
                    ? "border-[var(--color-primary)] bg-[var(--color-primary-muted)]"
                    : "border-[var(--color-border)] hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)]"
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-sm font-semibold ${
                    selected
                      ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                      : "bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]"
                  }`}
                >
                  {String.fromCharCode(65 + index)}
                </div>

                <span
                  className={`text-sm leading-6 ${
                    selected
                      ? "text-[var(--color-text)]"
                      : "text-[var(--color-text-secondary)]"
                  }`}
                >
                  {option}
                </span>

                {selected && (
                  <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[var(--color-border)] pt-5">
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={previousQuestion}
            disabled={currentQuestion === 0}
          >
            Previous
          </Button>

          {isLast ? (
            <Button
              size="sm"
              iconRight={CheckCircle2}
              onClick={handleSubmitQuiz}
              disabled={Object.keys(answers).length !== totalQuestions}
            >
              Submit quiz
            </Button>
          ) : (
            <Button
              size="sm"
              iconRight={ArrowRight}
              onClick={nextQuestion}
              disabled={answers[currentQuestion] === undefined}
            >
              Next
            </Button>
          )}
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-[var(--color-text-faint)]">
        {Object.keys(answers).length} of {totalQuestions} questions answered
      </p>
    </div>
  );
};

/* ================= Results ================= */

const QuizResults = ({ quiz, score, answers, restartQuiz, topic }) => {
  const total = quiz.questions.length;
  const percentage = Math.round((score / total) * 100);

  const getMessage = () => {
    if (percentage >= 90) return "Excellent work! You really know this topic.";
    if (percentage >= 70)
      return "Great job! Keep practicing to master this topic.";
    if (percentage >= 50)
      return "Good attempt! Review the explanations and try again.";
    return "Keep learning! Review the material and try again.";
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-warning-muted)]">
          <Trophy className="h-6 w-6 text-[var(--color-warning)]" />
        </div>

        <p className="text-sm text-[var(--color-text-muted)]">
          Quiz completed
        </p>
        <div className="mt-2 text-4xl font-bold tracking-tight">
          {percentage}%
        </div>

        <p className="mt-3 text-sm text-[var(--color-text-muted)]">
          {score} out of {total} correct — {topic}
        </p>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          {getMessage()}
        </p>

        <Button
          icon={RotateCcw}
          onClick={restartQuiz}
          className="mt-6"
          variant="secondary"
        >
          Take another quiz
        </Button>
      </div>

      <h3 className="mb-3 text-base font-semibold">Review answers</h3>

      <div className="space-y-3">
        {quiz.questions.map((question, index) => {
          const correct = answers[index] === question.correct_answer;

          return (
            <div
              key={index}
              className={`rounded-[var(--radius-lg)] border p-5 ${
                correct
                  ? "border-[var(--color-success)]/20 bg-[var(--color-success-muted)]"
                  : "border-[var(--color-danger)]/20 bg-[var(--color-danger-muted)]"
              }`}
            >
              <div className="flex gap-3.5">
                <div className="shrink-0 pt-0.5">
                  {correct ? (
                    <CheckCircle2 className="h-4.5 w-4.5 text-[var(--color-success)]" />
                  ) : (
                    <XCircle className="h-4.5 w-4.5 text-[var(--color-danger)]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-6 text-[var(--color-text)]">
                    {index + 1}. {question.question}
                  </p>

                  <p className="mt-3 text-xs text-[var(--color-text-muted)]">
                    Your answer
                  </p>
                  <p
                    className={`mt-0.5 text-sm ${
                      correct
                        ? "text-[var(--color-success)]"
                        : "text-[var(--color-danger)]"
                    }`}
                  >
                    {question.options[answers[index]] || "Not answered"}
                  </p>

                  {!correct && (
                    <>
                      <p className="mt-3 text-xs text-[var(--color-text-muted)]">
                        Correct answer
                      </p>
                      <p className="mt-0.5 text-sm text-[var(--color-success)]">
                        {question.options[question.correct_answer]}
                      </p>
                    </>
                  )}

                  <div className="mt-3 rounded-[var(--radius-md)] bg-[var(--color-bg-subtle)] p-3">
                    <p className="text-xs font-medium text-[var(--color-text-muted)]">
                      Explanation
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[var(--color-text-secondary)]">
                      {question.explanation}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Quiz;
