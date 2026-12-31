"use client";

import { useState } from "react";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Toaster } from "@/components/ui/sonner";
import { Desk } from "@/features/workspace/components/desk";
import { createQueryClient } from "@/lib/query-client";
import { persistOptions } from "@/lib/query-persistence";

export default function Page() {
  const [client] = useState(createQueryClient);
  return (
    <PersistQueryClientProvider client={client} persistOptions={persistOptions}>
      <Desk />
      <Toaster position="bottom-right" duration={3000} />
    </PersistQueryClientProvider>
  );
}
