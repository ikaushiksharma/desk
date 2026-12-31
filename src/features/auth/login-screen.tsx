import { Brand } from "@/components/shared/brand";
import type { Session } from "@/types/desk";
import { LoginForm } from "./login-form";

export function LoginScreen({
  onLogin,
}: {
  onLogin: (session: Session) => void;
}) {
  return (
    <div className="center">
      <section className="grid gap-6 p-8 w-full max-w-sm">
        <Brand />
        <div>
          <h1>Welcome back</h1>
          <p>Sign in to your career workspace.</p>
        </div>
        <LoginForm onLogin={onLogin} />
      </section>
    </div>
  );
}
