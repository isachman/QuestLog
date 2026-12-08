import { useState, type FormEvent } from "react";
import { BookOpenCheck } from "lucide-react";

type AuthMode = "sign-in" | "create-account";
type AuthResult = { error?: string; notice?: string };

type AuthPanelProps = {
  initialError?: string | null;
  onAuthenticate: (
    mode: AuthMode,
    email: string,
    password: string,
  ) => Promise<AuthResult>;
};

export default function AuthPanel({
  initialError,
  onAuthenticate,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setIsSubmitting(true);

    try {
      const result = await onAuthenticate(mode, email.trim(), password);
      setError(result.error ?? null);
      setMessage(result.notice ?? null);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Authentication failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setMessage(null);
    setError(null);
  }

  return (
    <main className="auth-page">
      <a className="brand auth-brand" href="/" aria-label="Questing home">
        <BookOpenCheck aria-hidden="true" size={22} />
        <span>QUESTING</span>
      </a>
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">YOUR PERSONAL QUEST LOG</p>
        <h1 id="auth-title">
          {mode === "sign-in" ? "Welcome back" : "Start your quest log"}
        </h1>
        <p className="auth-description">
          Sign in to keep your quests in sync across your devices.
        </p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={
                mode === "sign-in" ? "current-password" : "new-password"
              }
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {(error || initialError) && (
            <p className="form-message form-message-error" role="alert">
              {error ?? initialError}
            </p>
          )}
          {message && (
            <p className="form-message" role="status">
              {message}
            </p>
          )}
          <button className="button button-primary auth-submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Please wait..."
              : mode === "sign-in"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
        <p className="auth-switch">
          {mode === "sign-in" ? "New here?" : "Already have an account?"}{" "}
          <button
            className="text-button"
            type="button"
            onClick={() =>
              changeMode(
                mode === "sign-in" ? "create-account" : "sign-in",
              )
            }
          >
            {mode === "sign-in" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </section>
    </main>
  );
}
