import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";
import type { Session } from "@/types/desk";

export function LoginForm({
  onLogin,
}: {
  onLogin: (session: Session) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const session = await api.login({
        username: String(form.get("username")),
        password: String(form.get("password")),
      });
      toast.dismiss();
      onLogin(session);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label>
        Username
        <Input name="username" required autoComplete="username" />
      </label>
      <label>
        Password
        <Input
          type="password"
          name="password"
          required
          minLength={10}
          autoComplete="current-password"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button size="lg" disabled={busy}>
        {busy ? "Checking…" : "Sign in"}
      </Button>
    </form>
  );
}
