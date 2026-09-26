import { useState } from "react";
import {
  CheckCircle2,
  Mic2,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

import { startInterview, submitInterviewAnswer } from "../services/api";
import AppLayout from "../components/AppLayout";
import { Alert, Badge, Button, PageHeader } from "../components/ui";
import Input, { Textarea } from "../components/ui/Input";

const Interview = () => {
  const [topic, setTopic] = useState("");

  const [started, setStarted] = useState(false);
  const [question, setQuestion] = useState("");

  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async (e) => {
    e.preventDefault();

    if (!topic.trim()) {
      setError("Please enter an interview topic.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);
      setAnswer("");

      const data = await startInterview(topic.trim());

      setQuestion(data.question);
      setStarted(true);
    } catch (error) {
      setError(error.message || "Failed to start interview. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!answer.trim()) {
      setError("Please enter your answer.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await submitInterviewAnswer({
        topic: topic.trim(),
        previous_question: question,
        student_answer: answer.trim(),
      });

      setResult(data);
      setQuestion(data.next_question);
      setAnswer("");
    } catch (error) {
      setError(error.message || "Failed to evaluate your answer.");
    } finally {
      setLoading(false);
    }
  };

  const resetInterview = () => {
    setTopic("");
    setStarted(false);
    setQuestion("");
    setAnswer("");
    setResult(null);
    setError("");
  };

  return (
    <AppLayout>
      <PageHeader
        title="AI Interviewer"
        description="Practice technical interviews and get structured feedback."
        icon={Mic2}
        actions={
          started && (
            <Badge variant="success">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" />
              Interview active
            </Badge>
          )
        }
      />

      {!started && (
        <div className="mx-auto max-w-xl">
          <form
            onSubmit={handleStart}
            className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7"
          >
            <label className="mb-2 block text-sm font-medium text-[var(--color-text-secondary)]">
              Interview topic
            </label>

            <Input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Transformers, Python, Machine Learning"
            />

            {error && (
              <Alert variant="error" className="mt-4">
                {error}
              </Alert>
            )}

            <Button
              type="submit"
              loading={loading}
              icon={!loading ? Sparkles : undefined}
              className="mt-5 w-full"
            >
              {loading ? "Starting interview..." : "Start interview"}
            </Button>
          </form>
        </div>
      )}

      {started && (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-[var(--color-text-muted)]">
                Interview topic
              </p>
              <h2 className="text-lg font-semibold">{topic}</h2>
            </div>

            <Button variant="secondary" size="sm" onClick={resetInterview}>
              End interview
            </Button>
          </div>

          <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                <Mic2 className="h-4 w-4 text-[var(--color-primary)]" />
              </div>

              <div>
                <p className="text-sm font-medium text-[var(--color-primary)]">
                  AI Interviewer
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Technical question
                </p>
              </div>
            </div>

            <p className="text-base leading-7 text-[var(--color-text)]">
              {question}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
          >
            <label className="mb-3 block text-sm font-medium text-[var(--color-text-secondary)]">
              Your answer
            </label>

            <Textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={7}
              placeholder="Explain your answer in detail..."
            />

            {error && (
              <Alert variant="error" className="mt-4">
                {error}
              </Alert>
            )}

            <div className="mt-4 flex justify-end">
              <Button
                type="submit"
                loading={loading}
                iconRight={!loading ? Send : undefined}
              >
                {loading ? "Evaluating..." : "Submit answer"}
              </Button>
            </div>
          </form>

          {result && (
            <div className="space-y-4">
              <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-success-muted)]">
                      <Trophy className="h-5 w-5 text-[var(--color-success)]" />
                    </div>

                    <div>
                      <p className="text-sm text-[var(--color-text-muted)]">
                        Your score
                      </p>
                      <p className="text-2xl font-bold">
                        {result.score}
                        <span className="text-base text-[var(--color-text-faint)]">
                          /10
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className="max-w-xs text-sm text-[var(--color-text-secondary)]">
                    {result.evaluation}
                  </p>
                </div>
              </div>

              {result.correct_points?.length > 0 && (
                <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                  <div className="mb-3 flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
                    <h3 className="text-sm font-semibold">
                      What you got right
                    </h3>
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
                </div>
              )}

              {result.missing_or_incorrect?.length > 0 && (
                <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                  <div className="mb-3 flex items-center gap-2.5">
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
                </div>
              )}

              <div className="rounded-[var(--radius-xl)] border border-[var(--color-primary)]/20 bg-[var(--color-primary-muted)] p-6">
                <div className="mb-3 flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
                  <h3 className="text-sm font-semibold">How to improve</h3>
                </div>

                <p className="text-sm leading-7 text-[var(--color-text-secondary)]">
                  {result.improvement}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
};

export default Interview;
