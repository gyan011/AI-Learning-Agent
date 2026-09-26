import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Mic2,
  MoreHorizontal,
  Play,
  Map,
  MessageSquare,
  RefreshCw,
  Target,
  Trophy,
} from "lucide-react";

import { getProgress } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

import AppLayout from "../components/AppLayout";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  Skeleton,
} from "../components/ui";

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [showAllProgress, setShowAllProgress] = useState(false);
  const [showProgressMenu, setShowProgressMenu] = useState(false);

  const loadProgress = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await getProgress();
      setProgress(data.progress || []);
    } catch (error) {
      console.error("Failed to load progress:", error);
      setError(error.message || "Failed to load progress.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const totalActivities = progress.length;

  const averageScore =
    totalActivities > 0
      ? Math.round(
          progress.reduce(
            (sum, item) => sum + Number(item.percentage || 0),
            0
          ) / totalActivities
        )
      : 0;

  const uniqueTopics = new Set(progress.map((item) => item.topic)).size;

  const quizActivities = progress.filter(
    (item) => item.activity_type?.toLowerCase() === "quiz"
  ).length;

  const interviewActivities = progress.filter(
    (item) => item.activity_type?.toLowerCase() === "interview"
  ).length;

  const recentActivities = progress.slice(0, 5);

  const displayedProgress = showAllProgress ? progress : progress.slice(0, 5);

  const nextLearningRoute = useMemo(() => {
    if (progress.length === 0) return "/planner";

    const activityType = progress[0]?.activity_type?.toLowerCase();

    if (activityType === "quiz") return "/interview";
    if (activityType === "interview") return "/tutor";
    if (activityType === "evaluation") return "/planner";
    if (activityType === "tutor") return "/quiz";

    return "/planner";
  }, [progress]);

  const getActivityRoute = (activityType) => {
    const type = activityType?.toLowerCase();

    switch (type) {
      case "quiz":
        return "/quiz";
      case "interview":
        return "/interview";
      case "evaluation":
        return "/evaluation";
      case "tutor":
        return "/tutor";
      default:
        return "/planner";
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title={`Welcome back, ${user?.name || "Learner"}`}
        description="Keep learning, keep growing, and let AI guide your journey."
        actions={
          <Button
            variant="secondary"
            icon={ArrowUpRight}
            onClick={() => navigate("/planner")}
          >
            Today's learning
          </Button>
        }
      />

      {error && (
        <Alert
          variant="error"
          className="mb-6"
          action={
            <button
              onClick={() => loadProgress(true)}
              className="shrink-0 text-xs font-medium underline underline-offset-2"
            >
              Retry
            </button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Stats */}
      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Average progress"
          value={loading ? null : `${averageScore}%`}
          subtitle={
            totalActivities > 0
              ? "Across all activities"
              : "Start learning to track"
          }
          icon={Target}
        />

        <StatCard
          title="Activities"
          value={loading ? null : totalActivities}
          subtitle={
            totalActivities > 0
              ? `${quizActivities} quizzes completed`
              : "No activities yet"
          }
          icon={Activity}
        />

        <StatCard
          title="Topics"
          value={loading ? null : uniqueTopics}
          subtitle={
            uniqueTopics > 0 ? "Topics practiced" : "Explore your first topic"
          }
          icon={BookOpen}
        />

        <StatCard
          title="Interviews"
          value={loading ? null : interviewActivities}
          subtitle={
            interviewActivities > 0
              ? "Interview sessions"
              : "Practice your first interview"
          }
          icon={Mic2}
        />
      </section>

      {/* Tools */}
      <section className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">AI learning tools</h2>
            <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
              Choose a tool and continue learning.
            </p>
          </div>

          <button
            onClick={() => navigate("/planner")}
            className="hidden items-center gap-1 text-sm font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] sm:flex"
          >
            View all
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <ToolCard
            icon={MessageSquare}
            title="AI Tutor"
            description="Ask questions and learn with an intelligent AI tutor."
            label="Start learning"
            to="/tutor"
          />

          <ToolCard
            icon={ClipboardCheck}
            title="Smart Quiz"
            description="Test your knowledge with AI-generated quizzes."
            label="Take quiz"
            to="/quiz"
          />

          <ToolCard
            icon={Mic2}
            title="Interview"
            description="Practice technical interviews with AI."
            label="Start interview"
            to="/interview"
          />

          <ToolCard
            icon={Map}
            title="Learning Planner"
            description="Build a personalized AI-powered learning path."
            label="View plan"
            to="/planner"
          />
        </div>
      </section>

      {/* Progress + Activity */}
      <section className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Learning progress</h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                Your latest learning performance.
              </p>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowProgressMenu(!showProgressMenu)}
                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
                aria-label="Progress options"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {showProgressMenu && (
                <div className="absolute right-0 top-9 z-20 w-52 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-1 shadow-lg">
                  <button
                    onClick={() => {
                      loadProgress(true);
                      setShowProgressMenu(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh progress
                  </button>

                  <button
                    onClick={() => {
                      navigate("/planner");
                      setShowProgressMenu(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
                  >
                    <Map className="h-4 w-4" />
                    Open planner
                  </button>

                  <button
                    onClick={() => {
                      setShowAllProgress(true);
                      setShowProgressMenu(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
                  >
                    <Activity className="h-4 w-4" />
                    Show all progress
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="space-y-5">
                <ProgressSkeleton />
                <ProgressSkeleton />
                <ProgressSkeleton />
                <ProgressSkeleton />
              </div>
            ) : progress.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No progress yet"
                description="Complete your first quiz or interview and your progress will appear here."
                action={
                  <Button size="sm" onClick={() => navigate("/quiz")}>
                    Start learning
                  </Button>
                }
              />
            ) : (
              <div className="space-y-5">
                {displayedProgress.map((item, index) => (
                  <ProgressRow
                    key={`${item.topic}-${item.created_at}-${index}`}
                    topic={item.topic}
                    percentage={Number(item.percentage || 0)}
                    activityType={item.activity_type}
                    onClick={() =>
                      navigate(getActivityRoute(item.activity_type))
                    }
                  />
                ))}

                {progress.length > 5 && (
                  <button
                    onClick={() => setShowAllProgress(!showAllProgress)}
                    className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] py-2.5 text-xs font-medium text-[var(--color-primary)] transition-colors hover:bg-[var(--color-surface-hover)]"
                  >
                    {showAllProgress
                      ? "Show less"
                      : `View all ${progress.length} activities`}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Recent activity</h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                Your latest learning sessions.
              </p>
            </div>
            <Activity className="h-4 w-4 text-[var(--color-text-muted)]" />
          </div>

          <div className="p-5">
            {loading ? (
              <div className="space-y-5">
                <ActivitySkeleton />
                <ActivitySkeleton />
                <ActivitySkeleton />
              </div>
            ) : recentActivities.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No learning activity yet"
                description="Start a quiz or interview to see activity here."
                action={
                  <Button size="sm" onClick={() => navigate("/quiz")}>
                    Start your first quiz
                  </Button>
                }
              />
            ) : (
              <div className="space-y-5">
                {recentActivities.map((activity, index) => (
                  <ActivityItem
                    key={`${activity.topic}-${activity.created_at}-${index}`}
                    activity={activity}
                    onClick={() =>
                      navigate(getActivityRoute(activity.activity_type))
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* Continue learning */}
      <section className="mt-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning-muted)]">
              <Trophy className="h-4.5 w-4.5 text-[var(--color-warning)]" />
            </div>

            <div>
              <h3 className="text-sm font-semibold">
                Keep your learning momentum going
              </h3>
              <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
                Complete more quizzes and interviews to build your record.
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            icon={Play}
            iconRight={ArrowUpRight}
            onClick={() => navigate(nextLearningRoute)}
            className="w-fit"
          >
            Continue learning
          </Button>
        </div>
      </section>
    </AppLayout>
  );
};

/* ================= SUB-COMPONENTS ================= */

const StatCard = ({ title, value, subtitle, icon: Icon }) => {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-[var(--color-text-muted)]">{title}</p>

          {value === null ? (
            <Skeleton className="mt-2 h-8 w-14" />
          ) : (
            <p className="mt-1 text-2xl font-semibold tracking-tight">
              {value}
            </p>
          )}

          <p className="mt-1.5 text-xs text-[var(--color-text-faint)]">
            {subtitle}
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-hover)]">
          <Icon className="h-4 w-4 text-[var(--color-text-secondary)]" />
        </div>
      </div>
    </Card>
  );
};

const ToolCard = ({ icon: Icon, title, description, label, to }) => {
  return (
    <Card hoverable className="p-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
        <Icon className="h-4.5 w-4.5 text-[var(--color-primary)]" />
      </div>

      <h3 className="mt-4 text-sm font-semibold">{title}</h3>

      <p className="mt-1.5 min-h-10 text-sm leading-6 text-[var(--color-text-muted)]">
        {description}
      </p>

      <Button
        to={to}
        variant="secondary"
        size="sm"
        iconRight={ArrowUpRight}
        className="mt-4 w-full"
      >
        {label}
      </Button>
    </Card>
  );
};

const ProgressRow = ({ topic, percentage, activityType, onClick }) => {
  const safePercentage = Math.min(100, Math.max(0, percentage));

  return (
    <button onClick={onClick} className="w-full text-left">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface-hover)]">
            <BookOpen className="h-3.5 w-3.5 text-[var(--color-text-secondary)]" />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[var(--color-text)]">
              {topic}
            </p>
            <p className="text-xs capitalize text-[var(--color-text-faint)]">
              {activityType}
            </p>
          </div>
        </div>

        <span className="shrink-0 text-sm font-semibold text-[var(--color-text-secondary)]">
          {Math.round(safePercentage)}%
        </span>
      </div>

      <ProgressBar value={safePercentage} />
    </button>
  );
};

const ActivityItem = ({ activity, onClick }) => {
  const percentage = Math.round(Number(activity.percentage || 0));
  const activityType = activity.activity_type || "activity";

  return (
    <button onClick={onClick} className="flex w-full gap-3 text-left">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary-muted)]">
        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-primary)]" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium capitalize text-[var(--color-text)]">
              {activityType}
            </p>
            <p className="mt-0.5 truncate text-xs text-[var(--color-text-faint)]">
              {activity.topic}
            </p>
          </div>

          <Badge variant="primary" className="shrink-0">
            {percentage}%
          </Badge>
        </div>

        <p className="mt-1.5 text-[11px] text-[var(--color-text-faint)]">
          {activity.created_at}
        </p>
      </div>
    </button>
  );
};

const ProgressSkeleton = () => (
  <div>
    <div className="mb-2 flex justify-between">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-4 w-8" />
    </div>
    <Skeleton className="h-1.5 w-full rounded-full" />
  </div>
);

const ActivitySkeleton = () => (
  <div className="flex gap-3">
    <Skeleton className="h-7 w-7 shrink-0 rounded-[var(--radius-sm)]" />
    <div className="flex-1">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-2 h-3 w-32" />
    </div>
  </div>
);

export default Dashboard;
