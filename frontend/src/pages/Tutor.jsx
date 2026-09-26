import { useEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronRight,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

import { askTutor } from "../services/api";
import { useAuth } from "../context/AuthContext";
import AppLayout from "../components/AppLayout";
import { Avatar } from "../components/ui";
import { Textarea } from "../components/ui/Input";

const suggestions = [
  {
    title: "Explain attention",
    text: "Explain the attention mechanism in simple terms.",
  },
  {
    title: "What is RAG?",
    text: "What is Retrieval Augmented Generation?",
  },
  {
    title: "Learn Python",
    text: "Teach me Python functions with examples.",
  },
  {
    title: "Interview prep",
    text: "Help me prepare for an AI/ML interview.",
  },
];

const Tutor = () => {
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || loading) return;

    const userMessage = { role: "user", content: trimmedQuestion };

    setMessages((previous) => [...previous, userMessage]);
    setQuestion("");
    setLoading(true);

    try {
      const data = await askTutor(trimmedQuestion, messages);

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.answer },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: error.message || "Sorry, I couldn't generate an answer.",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => setMessages([]);

  return (
    <AppLayout fullBleed>
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] px-5">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-4 w-4 text-[var(--color-primary)]" />
            <h1 className="text-sm font-semibold">AI Tutor</h1>
          </div>

          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear chat
            </button>
          )}
        </div>

        {/* Body */}
        {messages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center overflow-y-auto px-5 py-10">
            <div className="w-full max-w-2xl">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary-muted)]">
                  <Bot className="h-5 w-5 text-[var(--color-primary)]" />
                </div>

                <h2 className="text-xl font-semibold tracking-tight">
                  What do you want to learn?
                </h2>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--color-text-muted)]">
                  Hi {user?.name?.split(" ")[0] || "there"} — ask about your
                  study material, a concept, some code, or interview prep.
                </p>
              </div>

              <div className="mt-8 grid gap-2.5 sm:grid-cols-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion.title}
                    onClick={() => setQuestion(suggestion.text)}
                    className="group flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-left transition-colors hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--color-text)]">
                        {suggestion.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                        {suggestion.text}
                      </p>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-text-faint)] transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8"
          >
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                      <Bot className="h-4 w-4 text-[var(--color-primary)]" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-[var(--radius-lg)] px-4 py-3 sm:max-w-[75%] ${
                      message.role === "user"
                        ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                        : message.error
                          ? "border border-[var(--color-danger)]/25 bg-[var(--color-danger-muted)] text-[var(--color-danger)]"
                          : "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <div className="prose-app">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap text-sm leading-6">
                        {message.content}
                      </p>
                    )}
                  </div>

                  {message.role === "user" && (
                    <Avatar name={user?.name} size={32} />
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                    <Bot className="h-4 w-4 text-[var(--color-primary)]" />
                  </div>

                  <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--color-text-faint)]" />
                      <span
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--color-text-faint)]"
                        style={{ animationDelay: "100ms" }}
                      />
                      <span
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--color-text-faint)]"
                        style={{ animationDelay: "200ms" }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="shrink-0 border-t border-[var(--color-border)] px-4 py-4 sm:px-8">
          <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
            <div className="relative rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors focus-within:border-[var(--color-primary)]">
              <Textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder="Ask your AI tutor anything..."
                rows={1}
                disabled={loading}
                className="max-h-32 min-h-[3.25rem] border-none bg-transparent pr-14"
              />

              <button
                type="submit"
                disabled={!question.trim() || loading}
                className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>

            <p className="mt-2 text-center text-[11px] text-[var(--color-text-faint)]">
              AI Tutor can make mistakes. Verify important information. Press
              Enter to send, Shift + Enter for a new line.
            </p>
          </form>
        </div>
      </div>
    </AppLayout>
  );
};

export default Tutor;
