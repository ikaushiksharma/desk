import type {
  Job,
  JobStatus,
  PracticeDay,
  PracticeStatus,
  Question,
  Session,
  StatusChange,
} from "@/types/desk";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  // A platform error page is not JSON.
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new ApiError(
      data?.error ?? "Desk is unavailable. Try again.",
      response.status,
    );
  return data;
}

export const api = {
  session: () => request<Session>("auth/session"),
  login: (credentials: { username: string; password: string }) =>
    request<Session>("auth/login", "POST", credentials),
  logout: () => request<Session>("auth/logout", "POST", {}),
  jobs: () => request<Job[]>("jobs"),
  saveJob: (change: StatusChange<JobStatus | "">) =>
    request<Job>("jobs", "PATCH", change),
  practice: () => request<PracticeDay[]>("practice"),
  saveQuestion: (change: StatusChange<PracticeStatus>) =>
    request<Question>("practice", "PATCH", change),
};
