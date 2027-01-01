# Desk

A personal job tracker and interview practice app built with Next.js, TypeScript and MongoDB. Next.js routes handle sign-in and read and update Notion. The application makes no runtime filesystem writes.

## Project structure

```
src/
  app/            Pages, layout and API routes (api/auth, api/jobs, api/practice)
  components/ui/      shadcn/ui primitives and SpotlightCard
  components/shared/  Controls used by more than one feature
  features/
    applications/     Job list, board, dialog and filters
    practice/         Interview questions and filters
    workspace/        Header, tabs, loading, caching and saving
    auth/             Sign-in screen
  hooks/          URL state and clock hooks
  lib/            Browser API client, query cache, routes, dates and constants
  server/         MongoDB, sessions, encryption and Notion. Never import this from a component.
  styles/         Styles by area. app/globals.css imports them in cascade order.
  types/          Shared types
tests/            Tests, fixtures and the test database helper
scripts/          One-time account migration
```

Modules that the tests load directly use relative imports with a `.ts` extension, because Node runs them without a build. Components use the `@/` alias for `src/`.

## Deploy to Vercel

Import this repository as a Next.js project. Use the repository root, the default build command and the default output directory. Set both sensitive production variables using the values from your private local environment.

- `MONGODB_URI` connects to the MongoDB deployment containing the migrated account. Desk uses the `desk` database.
- `DESK_KEY` is the same 64-character hexadecimal encryption key used during migration. A different key cannot decrypt the existing Notion token.

Make sure MongoDB permits connections from your deployment. Deploy and sign in with your existing Desk login.

## Local development

Install Node.js 22.18 or newer and pnpm. Set the same two variables in .env.local, run `pnpm install` and `pnpm dev`, then open http://127.0.0.1:4317. For production builds run `pnpm build` followed by `pnpm start`. Run `pnpm typecheck` and `pnpm test` for offline checks.

### Integration tests

Set `DESK_TEST_MONGODB_URI` to a disposable MongoDB server, then run `pnpm test`. Database tests are skipped when this variable is absent. Each integration test creates and drops a randomly named database. The tests exercise overlapping practice saves with simulated Notion responses and the login, session and logout routes with a test account.

## Account and sessions

The one-time local command `pnpm migrate` reads the legacy .desk.json file, creates the owner if absent, encrypts the Notion token with AES-256-GCM and verifies the saved account. This has already been run for the original installation. Do not upload either local file to Vercel. The server uses MongoDB for password verification and stores only hashes of random session identifiers. Sessions expire after 12 hours and logout revokes them.

## Sync

Desk keeps loaded records for five hours, including across reloads. After that it shows the saved copy and updates it in the background. Refresh always retrieves current records. To change the time, edit `staleTime` in `src/features/workspace/section.ts`. TanStack Query's persister stores the copy in this browser's IndexedDB and removes it on sign-out or when the session expires. If you change the shape of the stored records, change `buster` in `src/lib/query-persistence.ts` to discard old copies.

Status changes appear at once and save in the background, one at a time per section. If a save fails, the status returns to its last saved value and a message offers Refresh.

Job edits update only Status. The saved view filters reflect the Notion configuration at build time. The default Visa filter is available separately from All jobs.

Practice uses the archive's dated level-two headings and top-level numbered problems, checkboxes and design, JavaScript and React prompts. Interview prep lists every parsed question across all dates. Search and filter by Pending, Needs revision or Done. The first status edit adds a linked Notion checkbox after the question. Desk uses an unchecked Practiced checkbox for Pending, an unchecked Needs revision checkbox for revision and a checked checkbox for Done. Existing Practiced checkboxes continue to work. If the question itself is a Notion checkbox, Desk uses its checked state and an orange background for revision. New archive formats or nested questions may require a parser update.

Coding questions show a download instead of their text. The question's topic decides which:

| Topic                                      | Download                                                                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| JavaScript, TypeScript                     | `jsts-yyyy-mm-dd-function-name.ts` with the prompt as a comment above the starter code                                                           |
| React, NestJS, Machine coding, Spring Boot | `react-yyyy-mm-dd-title.zip`, or `nest-`, `machine-coding-` or `spring-boot-`, holding a folder of the same name with the prompt as a `.md` file |
| SQL                                        | `sql-yyyy-mm-dd-title.sql` with the prompt and expected output as comments                                                                       |

Files are built in the browser by `src/features/practice/starter/`. The function name comes from the starter code, then the prompt, then the title. Notion tables are not read, so write expected output as text or a code block.

Practice saves use a MongoDB lock per question in `practiceLocks`. If another browser tab is already saving the same question, Desk returns HTTP 409. Wait for the first save to finish and refresh before retrying. A stopped function's lock can be reclaimed after 90 seconds.

The summary bars count items on the last 14 dates represented in the data. Jobs use Date Found and practice uses the set date. Hover over a bar for the date and count.

The dark interface uses shadcn/ui, Sonner, and React Bits SpotlightCard. See src/components/ui/REACT-BITS-LICENSE.md.

## Bookmarking views

The application paths are `/applications/all`, `/applications/pipeline`, `/applications/follow-ups`, `/applications/ready-to-apply` and `/applications/visa`. Practice uses `/interview-prep`.

- `/applications/follow-ups?q=engineer&status=applied&sort=oldest&page=2`
- `/interview-prep?status=needs-revision&sort=question`

Opening a job adds `job`. Expanded questions each add an `open` ID. Default settings are omitted. The URL restores the visible tab after sign-in. Within the same browser tab, switching sections remembers each section's last view. Search edits are grouped until blur or Enter. Search text and IDs are visible in browser history and copied links. Access to live data still requires sign-in.
