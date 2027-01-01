import { useEffect } from "react";
import { useIsMutating } from "@tanstack/react-query";
import { BookOpen, BriefcaseBusiness, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api-client";
import type { Session } from "@/types/desk";

export function WorkspaceHeader({
  user,
  onSession,
}: {
  user: string;
  onSession: (session: Session) => void;
}) {
  const saving = useIsMutating({ mutationKey: ["save"] }) > 0;

  // Saves run in the background, so closing the tab could drop queued ones.
  useEffect(() => {
    if (!saving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving]);

  async function signOut() {
    try {
      onSession(await api.logout());
    } catch (error) {
      if (error instanceof Error) toast.error(error.message);
    }
  }

  return (
    <header>
      <div className="navbar">
        <Brand />
        <TabsList aria-label="Workspace">
          <TabsTrigger value="jobs">
            <BriefcaseBusiness />
            Applications
          </TabsTrigger>
          <TabsTrigger value="practice">
            <BookOpen />
            Interview prep
          </TabsTrigger>
        </TabsList>
        <div className="account">
          <span title={user}>{user.slice(0, 2).toUpperCase()}</span>
          <Button
            disabled={saving}
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            onClick={signOut}
          >
            <LogOut />
          </Button>
        </div>
      </div>
    </header>
  );
}
