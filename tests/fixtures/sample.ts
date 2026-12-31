import type {
  Job,
  JobStatus,
  PracticeDay,
  PracticeStatus,
} from "../../src/types/desk.ts";

const jobRows: [string, string, string, number, string][] = [
  ["Linear", "Frontend Engineer", "Remote", 3, "linear.app/careers"],
  ["Stripe", "Software Engineer, Payments", "Bengaluru", 1, "stripe.com/jobs"],
  ["Vercel", "Full Stack Engineer", "Remote", 0, "vercel.com/careers"],
  ["Figma", "Product Engineer", "Bengaluru", 2, "figma.com/careers"],
  [
    "Notion",
    "Software Engineer, Platform",
    "Hyderabad",
    1,
    "notion.com/careers",
  ],
  ["Razorpay", "Backend Engineer", "Bengaluru", 0, "razorpay.com/jobs"],
  ["Visa", "Software Engineer I", "Bengaluru", 1, "visa.com/careers"],
  ["Postman", "Frontend Engineer", "Remote", 4, "postman.com/careers"],
  ["GitHub", "Software Engineer, API", "Remote", 0, "github.careers"],
  [
    "Atlassian",
    "Full Stack Developer",
    "Pune",
    3,
    "atlassian.com/company/careers",
  ],
  ["Slack", "Frontend Engineer", "Remote", 1, "slack.com/careers"],
  ["Adobe", "Software Engineer II", "Noida", 0, "adobe.com/careers"],
  ["Shopify", "Backend Developer", "Remote", 1, "shopify.com/careers"],
  ["Uber", "Software Engineer", "Hyderabad", 6, "uber.com/careers"],
  ["Dropbox", "Web Engineer", "Remote", 0, "jobs.dropbox.com"],
];
const jobStatuses: JobStatus[] = [
  "Not Applied",
  "Applied",
  "Pending",
  "In Progress",
  "Rejected",
  "Accepted",
  "Closed",
];
export const jobs: Job[] = jobRows.map(
  ([Company, Role, Location, s, url], i) => {
    const date = "2026-12-" + (30 - i);
    return {
      id: String(i),
      url: "",
      Company,
      Role,
      Location,
      Status: jobStatuses[s] ?? "",
      Posting: "https://" + url,
      "Date Found": date,
      "Date Applied": s ? date : "",
      "Follow-up": s && s < 4 ? "2027-01-0" + (1 + (i % 7)) : "",
      "Next Step":
        s === 0
          ? "Review the role and tailor your resume."
          : s < 4
            ? "Check for a reply."
            : "",
      "Resume Type": Role.includes("Frontend")
        ? "Frontend"
        : Role.includes("Backend")
          ? "Backend"
          : "Fullstack",
    };
  },
);
export const practice: PracticeDay[] = [
  [
    "Intersection of Two Arrays",
    "Find Peak Element",
    "System design · Reliable report generation",
    "React · Dependent dropdowns",
  ],
  ["Two Sum", "System design · Order processing"],
].map((titles, i) => ({
  date: "2026-12-" + (30 - i),
  intro: [],
  questions: titles.map((title, j) => ({
    id: i + "-" + j,
    title,
    topic: title.includes(" · ") ? title.split(" · ")[0]! : "DSA",
    status: (!j
      ? "Done"
      : j === 1 && !i
        ? "Needs revision"
        : "Pending") as PracticeStatus,
    lines: [
      {
        links: [],
        text: [
          [
            "Return the distinct integers that occur in both input arrays, in any order.",
            "Find any peak in an array of unequal adjacent elements in logarithmic time.",
            "Design a monthly reporting API that can recover from a worker crash. How would you handle retries?",
            "Build linked dropdowns. Prevent stale responses when the first selection changes.",
          ],
          [
            "Return two indices whose values add up to the target.",
            "How would you prevent duplicate orders during retries?",
          ],
        ][i]![j]!,
      },
    ],
  })),
}));
