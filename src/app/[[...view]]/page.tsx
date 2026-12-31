"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { Desk } from "@/features/workspace/components/desk";
import { createQueryClient } from "@/lib/query-client";

export default function Page() {
  const [client] = useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      <Desk />
      <Toaster position="bottom-right" duration={3000} />
    </QueryClientProvider>
  );
}
