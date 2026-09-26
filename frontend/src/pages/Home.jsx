import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  MessageSquare,
  Mic2,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";

import { Logo } from "../components/ui";

const features = [
  {
    icon: MessageSquare,
    title: "AI Tutor",
    description:
      "Ask questions and get contextual explanations grounded in your own study material.",
  },
  {
    icon: ClipboardCheck,
    title: "Smart Quiz",
    description:
      "Generate quizzes that test understanding of a topic, not just memorization.",
  },
  {
    icon: Mic2,
    title: "AI Interview",
    description:
      "Practice technical interviews and get structured feedback on every answer.",
  },
  {
    icon: BarChart3,
    title: "Learning Planner",
    description:
      "See your weak areas and get a plan for what to study next, based on real results.",
  },
];

const steps = [
  {
    number: "01",
    icon: FileText,
    title: "Upload your material",
    text: "Add PDFs, notes, or any learning document you already have.",
  },
  {
    number: "02",
    icon: BookOpen,
    title: "AI understands your content",
    text: "Documents are chunked, embedded, and stored so answers stay grounded in your material.",
  },
  {
    number: "03",
    icon: MessageSquare,
    title: "Learn with AI",
    text: "The tutor, quiz, and interview tools retrieve relevant context to generate responses.",
  },
  {
    number: "04",
    icon: BarChart3,
    title: "Improve continuously",
    text: "Results are tracked over time to highlight weaknesses and recommend next steps.",
  },
];

const stack = [
  "React",
  "Tailwind CSS",
  "FastAPI",
  "LangChain",
  "Groq",
  "Chroma",
  "Hugging Face",
];

const Home = () => {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      {/* ================= NAVBAR ================= */}
      <nav className="border-b border-[var(--color-border)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />

          <div className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
            >
              How it works
            </a>
            <a
              href="#technology"
              className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
            >
              Technology
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="hidden rounded-[var(--radius-md)] px-3.5 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)] sm:block"
            >
              Sign in
            </Link>

            <Link
              to="/signup"
              className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)]"
            >
              Get started
            </Link>
          </div>
        </div>
      </nav>

      <main>
        {/* ================= HERO ================= */}
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-20 lg:pb-28 lg:pt-28">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] px-3 py-1 text-xs text-[var(--color-text-muted)]">
              <Sparkles className="h-3.5 w-3.5" />
              AI-powered personalized learning
            </div>

            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Study with an AI that actually knows your material.
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-[var(--color-text-secondary)]">
              Upload your notes, ask an AI tutor, practice with quizzes and
              mock interviews, and follow a learning plan built around your
              own results.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/signup"
                className="group inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)]"
              >
                Start learning
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>

              <a
                href="#how-it-works"
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-5 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Product preview */}
          <div className="mx-auto mt-16 max-w-4xl overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)]">
            <div className="flex items-center gap-1.5 border-b border-[var(--color-border)] px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border-hover)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border-hover)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border-hover)]" />
            </div>

            <div className="grid gap-px bg-[var(--color-border)] sm:grid-cols-4">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="bg-[var(--color-surface)] p-5"
                >
                  <feature.icon className="h-4 w-4 text-[var(--color-primary)]" />
                  <p className="mt-3 text-sm font-medium">{feature.title}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= FEATURES ================= */}
        <section id="features" className="border-y border-[var(--color-border)] bg-[var(--color-bg-subtle)] py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-xl text-center">
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
                Everything you need
              </p>
              <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">
                One workspace, four ways to learn
              </h2>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                    <feature.icon className="h-4 w-4 text-[var(--color-primary)]" />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold">
                    {feature.title}
                  </h3>

                  <p className="mt-1.5 text-sm leading-6 text-[var(--color-text-muted)]">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= HOW IT WORKS ================= */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
                How it works
              </p>
              <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">
                Turn your material into an AI learning system
              </h2>
              <p className="mt-4 text-sm leading-7 text-[var(--color-text-secondary)]">
                LearnAI uses Retrieval-Augmented Generation so every answer,
                quiz question, and evaluation stays grounded in what you
                actually uploaded — not generic guesses.
              </p>
            </div>

            <div className="space-y-3">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="flex gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-hover)]">
                    <step.icon className="h-4 w-4 text-[var(--color-text-secondary)]" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--color-text-faint)]">
                        {step.number}
                      </span>
                      <h3 className="text-sm font-semibold">{step.title}</h3>
                    </div>

                    <p className="mt-1.5 text-sm leading-6 text-[var(--color-text-muted)]">
                      {step.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= TECHNOLOGY ================= */}
        <section
          id="technology"
          className="border-y border-[var(--color-border)] bg-[var(--color-bg-subtle)] py-20"
        >
          <div className="mx-auto max-w-4xl px-6 text-center">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Built with modern AI
            </p>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">
              Under the hood
            </h2>

            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {stack.map((technology) => (
                <span
                  key={technology}
                  className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-sm text-[var(--color-text-secondary)]"
                >
                  {technology}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ================= CTA ================= */}
        <section className="mx-auto max-w-4xl px-6 py-20 text-center">
          <h2 className="text-2xl font-semibold sm:text-3xl">
            Ready to learn differently?
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-[var(--color-text-secondary)]">
            Turn your study material into a personalized, AI-guided learning
            workflow.
          </p>

          <Link
            to="/signup"
            className="mt-7 inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            Create your account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-[var(--color-border)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-6 text-sm text-[var(--color-text-faint)] sm:flex-row">
          <Logo size="sm" />
          <p>AI Learning Agent — RAG + AI Agents</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
