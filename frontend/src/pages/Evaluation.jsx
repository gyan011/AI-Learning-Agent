import { useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";

import { evaluateAnswer } from "../services/api";
import AppLayout from "../components/AppLayout";
import { Alert, Button, Card, EmptyState, PageHeader, ProgressBar } from "../components/ui";
import { Textarea } from "../components/ui/Input";

const Evaluation = () => {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleEvaluate = async (e) => {
    e.preventDefault();

    if (!question.trim()) {
      setError("Please enter a question.");
      return;
    }

    if (!answer.trim()) {
      setError("Please enter your answer.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const data = await evaluateAnswer(question.trim(), answer.trim());

      setResult(data);
    } catch (error) {
      setError(error.message || "Failed to evaluate your answer.");
    } finally {
      setLoading(false);
    }
  };

  const resetEvaluation = () => {
    setQuestion("");
    setAnswer("");
    setResult(null);
    setError("");
  };

  const scorePercentage = result ? result.overall_score * 10 : 0;

  return (
    <AppLayout>
      <PageHeader
        title="Answer Evaluation"
        description="Submit a question and answer to get a detailed, scored breakdown."
        icon={BarChart3}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Input */}
        <Card className="p-6">
          <form onSubmit={handleEvaluate}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                <MessageSquareText className="h-4 w-4 text-[var(--color-primary)]" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">Your response</h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Enter the question and your answer
                </p>
              </div>
            </div>

            <label className="mb-2 block text-sm font-medium text-[var(--color-text-secondary)]">
              Question
            </label>

            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={3}
              placeholder="e.g. What is the attention mechanism?"
              className="mb-5"
            />

            <label className="mb-2 block text-sm font-medium text-[var(--color-text-secondary)]">
              Your answer
            </label>

            <Textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={8}
              placeholder="Write your answer here..."
            />

            {error && (
              <Alert variant="error" className="mt-4">
                {error}
              </Alert>
            )}

            <div className="mt-5 flex gap-3">
              <Button
                type="submit"
                loading={loading}
                icon={!loading ? Sparkles : undefined}
                className="flex-1"
              >
                {loading ? "Evaluating..." : "Evaluate answer"}
              </Button>

              {(question || answer || result) && (
                <Button type="button" variant="secondary" onClick={resetEvaluation}>
                  Clear
                </Button>
              )}
            </div>
          </form>
        </Card>

        {/* Result */}
        <div>
          {!result && !loading && (
            <Card className="flex min-h-[420px] items-center">
              <EmptyState
                icon={Target}
                title="Your evaluation will appear here"
                description="Submit your answer and the AI will provide detailed feedback and a score."
              />
            </Card>
          )}

          {loading && (
            <Card className="flex min-h-[420px] items-center justify-center">
              <div className="text-center">
                <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-[var(--color-primary)]" />
                <p className="text-sm font-medium">
                  AI is evaluating your answer...
                </p>
                <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
                  Comparing your response with the study material.
                </p>
              </div>
            </Card>
          )}

          {result && !loading && (
            <div className="space-y-5">
              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-[var(--color-text-muted)]">
                      Overall score
                    </p>
                    <p className="mt-1 text-4xl font-bold tracking-tight">
                      {result.overall_score}
                      <span className="text-lg text-[var(--color-text-faint)]">
                        /10
                      </span>
                    </p>
                  </div>

                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[var(--color-primary)]/25">
                    <span className="text-base font-bold">
                      {scorePercentage}%
                    </span>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-6 text-[var(--color-text-secondary)]">
                  {result.feedback}
                </p>
              </Card>

              <div className="grid grid-cols-2 gap-3">
                <ScoreCard title="Correctness" score={result.correctness} />
                <ScoreCard title="Relevance" score={result.relevance} />
                <ScoreCard title="Completeness" score={result.completeness} />
                <ScoreCard title="Clarity" score={result.clarity} />
              </div>

              {result.correct_points?.length > 0 && (
                <Card className="p-6">
                  <div className="mb-3.5 flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
                    <h3 className="text-sm font-semibold">Correct points</h3>
                  </div>

                  <ul className="space-y-1.5">
                    {result.correct_points.map((point, index) => (
                      <li
                        key={index}
                        className="text-sm leading-6 text-[var(--color-text-secondary)]"
                      >
                        • {point}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {result.missing_or_incorrect?.length > 0 && (
                <Card className="p-6">
                  <div className="mb-3.5 flex items-center gap-2.5">
                    <XCircle className="h-4 w-4 text-[var(--color-danger)]" />
                    <h3 className="text-sm font-semibold">
                      Missing or incorrect
                    </h3>
                  </div>

                  <ul className="space-y-1.5">
                    {result.missing_or_incorrect.map((point, index) => (
                      <li
                        key={index}
                        className="text-sm leading-6 text-[var(--color-text-secondary)]"
                      >
                        • {point}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

const ScoreCard = ({ title, score }) => {
  return (
    <Card className="p-4">
      <p className="text-xs text-[var(--color-text-muted)]">{title}</p>

      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-xl font-bold">
          {score}
          <span className="text-sm text-[var(--color-text-faint)]">/10</span>
        </p>

        <ProgressBar value={score * 10} className="w-20" />
      </div>
    </Card>
  );
};

export default Evaluation;
