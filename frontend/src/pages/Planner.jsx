import { useState } from "react";
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Map,
  Sparkles,
  Target,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

import { getLearningPlan } from "../services/api";
import AppLayout from "../components/AppLayout";
import { Alert, Button, Card, EmptyState, PageHeader } from "../components/ui";

const focusAreas = [
  {
    icon: CheckCircle2,
    tone: "success",
    title: "Strong areas",
    description:
      "Continue practicing topics where your performance is already strong.",
  },
  {
    icon: Target,
    tone: "warning",
    title: "Weak areas",
    description:
      "Focus more time on concepts where your quiz or interview performance needs improvement.",
  },
  {
    icon: BookOpen,
    tone: "primary",
    title: "Recommended topics",
    description:
      "Follow the AI-generated topics and use them as your next study targets.",
  },
];

const toneClasses = {
  success: "bg-[var(--color-success-muted)] text-[var(--color-success)]",
  warning: "bg-[var(--color-warning-muted)] text-[var(--color-warning)]",
  primary: "bg-[var(--color-primary-muted)] text-[var(--color-primary)]",
};

const Planner = () => {
  const [plan, setPlan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generatePlan = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getLearningPlan();

      setPlan(data.plan);
    } catch (error) {
      setError(error.message || "Failed to generate learning plan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="Learning Planner"
        description="A personalized study plan based on your quiz and interview history."
        icon={Map}
        actions={
          <Button
            onClick={generatePlan}
            loading={loading}
            icon={!loading ? Sparkles : undefined}
          >
            {loading ? "Analyzing..." : plan ? "Regenerate plan" : "Generate plan"}
          </Button>
        }
      />

      {error && (
        <Alert variant="error" className="mb-6">
          {error}
        </Alert>
      )}

      {!plan && !loading && !error && (
        <Card>
          <EmptyState
            icon={Target}
            title="Ready to plan your next step?"
            description="Generate a personalized learning plan based on your completed quizzes and interviews."
            action={
              <Button size="sm" icon={Sparkles} onClick={generatePlan}>
                Generate plan
              </Button>
            }
          />
        </Card>
      )}

      {loading && (
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary-muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--color-primary)]" />
            </div>

            <div>
              <p className="text-sm font-medium">
                AI is analyzing your progress...
              </p>
              <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
                Reviewing your quiz and interview results.
              </p>
            </div>
          </div>
        </Card>
      )}

      {plan && !loading && (
        <div className="space-y-5">
          <Card className="p-6 sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                <Brain className="h-4.5 w-4.5 text-[var(--color-primary)]" />
              </div>
              <h2 className="text-base font-semibold">AI analysis</h2>
            </div>

            <div className="prose-app">
              <ReactMarkdown>{plan}</ReactMarkdown>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            {focusAreas.map((area) => (
              <Card key={area.title} className="p-5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] ${toneClasses[area.tone]}`}
                >
                  <area.icon className="h-4.5 w-4.5" />
                </div>

                <h3 className="mt-4 text-sm font-semibold">{area.title}</h3>

                <p className="mt-1.5 text-sm leading-6 text-[var(--color-text-muted)]">
                  {area.description}
                </p>
              </Card>
            ))}
          </div>

          <Card className="p-6 sm:p-7">
            <div className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning-muted)]">
                <Lightbulb className="h-4.5 w-4.5 text-[var(--color-warning)]" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">Your next action</h3>
                <p className="mt-1.5 text-sm leading-7 text-[var(--color-text-secondary)]">
                  Follow the recommended topics and complete another quiz or
                  interview to update your learning plan.
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppLayout>
  );
};

export default Planner;
