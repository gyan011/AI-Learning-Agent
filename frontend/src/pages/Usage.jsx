import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Coins,
  Layers,
  Loader2,
  MessageSquare,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { getUsage } from "../services/api";
import AppLayout from "../components/AppLayout";
import { Alert, Button, Card, EmptyState, PageHeader, ProgressBar } from "../components/ui";

const Usage = () => {
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsage = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getUsage();
      setUsage(data);
    } catch (err) {
      setError(err.message || "Failed to load usage statistics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsage();
  }, []);

  return (
    <AppLayout>
      <PageHeader
        title="AI Usage Analytics"
        description="Monitor your AI requests and token consumption."
        icon={BarChart3}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={loading}
            onClick={loadUsage}
          >
            Refresh
          </Button>
        }
      />

      {error && (
        <Alert variant="error" className="mb-6">
          {error}
        </Alert>
      )}

      {loading && !usage ? (
        <div className="flex min-h-[360px] items-center justify-center gap-2.5 text-sm text-[var(--color-text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading analytics...
        </div>
      ) : usage ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={Activity}
              label="Total requests"
              value={usage.total_requests}
            />
            <StatCard
              icon={Coins}
              label="Total tokens"
              value={usage.total_tokens.toLocaleString()}
            />
            <StatCard
              icon={MessageSquare}
              label="Input tokens"
              value={usage.input_tokens.toLocaleString()}
            />
            <StatCard
              icon={Sparkles}
              label="Output tokens"
              value={usage.output_tokens.toLocaleString()}
            />
          </div>

          <Card className="mt-6 p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                <BarChart3 className="h-4 w-4 text-[var(--color-primary)]" />
              </div>

              <div>
                <h2 className="text-sm font-semibold">Usage by feature</h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  See which AI tools consume the most tokens.
                </p>
              </div>
            </div>

            {usage.features.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No AI usage recorded yet"
                description="Use the AI tools and your usage will appear here."
              />
            ) : (
              <div className="space-y-3">
                {usage.features.map((item) => {
                  const share = Math.min(
                    (item.total_tokens / Math.max(usage.total_tokens, 1)) * 100,
                    100
                  );

                  return (
                    <div
                      key={item.feature}
                      className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-subtle)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-hover)]">
                            <Sparkles className="h-4 w-4 text-[var(--color-text-secondary)]" />
                          </div>

                          <div>
                            <p className="text-sm font-semibold capitalize">
                              {item.feature}
                            </p>
                            <p className="text-xs text-[var(--color-text-faint)]">
                              {item.requests} request
                              {item.requests !== 1 ? "s" : ""}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-semibold">
                            {item.total_tokens.toLocaleString()}
                          </p>
                          <p className="text-xs text-[var(--color-text-faint)]">
                            tokens
                          </p>
                        </div>
                      </div>

                      <ProgressBar value={share} className="mt-3.5" />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </>
      ) : null}
    </AppLayout>
  );
};

const StatCard = ({ icon: Icon, label, value }) => {
  return (
    <Card className="p-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
        <Icon className="h-4.5 w-4.5 text-[var(--color-primary)]" />
      </div>

      <p className="mt-4 text-sm text-[var(--color-text-muted)]">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
    </Card>
  );
};

export default Usage;
