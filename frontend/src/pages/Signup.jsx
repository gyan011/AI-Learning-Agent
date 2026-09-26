import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, User } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { Alert, Button, Logo } from "../components/ui";
import Input, { Field } from "../components/ui/Input";

const strengthColors = {
  Weak: "bg-[var(--color-danger)]",
  Medium: "bg-[var(--color-warning)]",
  Strong: "bg-[var(--color-primary)]",
  "Very strong": "bg-[var(--color-success)]",
};

const Signup = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const getPasswordStrength = () => {
    const password = form.password;

    if (!password) {
      return { label: "", width: "0%" };
    }

    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { label: "Weak", width: "25%" };
    if (score === 2) return { label: "Medium", width: "50%" };
    if (score === 3) return { label: "Strong", width: "75%" };
    return { label: "Very strong", width: "100%" };
  };

  const strength = getPasswordStrength();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!agree) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    try {
      setError("");
      setLoading(true);

      await register({
        name: form.name,
        email: form.email,
        password: form.password,
      });

      navigate("/dashboard");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7">
          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight">
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
              Start your personalized AI learning journey.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Full name" htmlFor="name">
              <Input
                id="name"
                type="text"
                name="name"
                icon={User}
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your name"
              />
            </Field>

            <Field label="Email address" htmlFor="email">
              <Input
                id="email"
                type="email"
                name="email"
                icon={Mail}
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
              />
            </Field>

            <Field label="Password" htmlFor="password">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                icon={Lock}
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                iconRight={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[var(--color-text-faint)] hover:text-[var(--color-text-secondary)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              {form.password && (
                <div className="mt-2">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--color-text-muted)]">
                      Password strength
                    </span>
                    <span className="text-[var(--color-text-secondary)]">
                      {strength.label}
                    </span>
                  </div>

                  <div className="h-1 overflow-hidden rounded-full bg-[var(--color-surface-hover)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strengthColors[strength.label] || ""
                      }`}
                      style={{ width: strength.width }}
                    />
                  </div>
                </div>
              )}
            </Field>

            <Field label="Confirm password" htmlFor="confirmPassword">
              <Input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                name="confirmPassword"
                icon={Lock}
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                iconRight={
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="text-[var(--color-text-faint)] hover:text-[var(--color-text-secondary)]"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />
            </Field>

            {error && <Alert variant="error">{error}</Alert>}

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--color-text-muted)]">
              <button
                type="button"
                onClick={() => setAgree(!agree)}
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                  agree
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                    : "border-[var(--color-border-hover)]"
                }`}
              >
                {agree && <Check className="h-3 w-3" />}
              </button>

              <span>
                I agree to the{" "}
                <span className="text-[var(--color-text-secondary)]">
                  Terms of Service
                </span>{" "}
                and{" "}
                <span className="text-[var(--color-text-secondary)]">
                  Privacy Policy
                </span>
              </span>
            </label>

            <Button
              type="submit"
              loading={loading}
              iconRight={ArrowRight}
              className="w-full"
            >
              {loading ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
            Already learning with LearnAI?{" "}
            <Link
              to="/login"
              className="font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
