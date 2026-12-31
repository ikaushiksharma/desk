import { api } from "@/lib/api-client";
import type { Section } from "@/features/workspace/section";
import type { Job, JobStatus } from "@/types/desk";

const patch = (jobs: Job[], id: string, fields: Partial<Job>) =>
  jobs.map((job) => (job.id === id ? ({ ...job, ...fields } as Job) : job));

export const jobsSection: Section<Job, JobStatus | "", Job> = {
  name: "jobs",
  load: api.jobs,
  save: api.saveJob,
  findStatus: (jobs, id) => jobs.find((job) => job.id === id)?.Status,
  withStatus: (jobs, id, Status) => patch(jobs, id, { Status }),
  withSaved: (jobs, saved) => patch(jobs, saved.id, saved),
};
