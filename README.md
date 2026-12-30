# Desk

A personal job tracker and interview practice app built with Next.js and MongoDB. Go handles login, session checks and logout. Next.js JavaScript routes read and update Notion. The application makes no runtime filesystem writes.

## Project structure

- `app/` contains the Next.js layout, global styles and page that manages the session and sign-in screen.
- `app/api/` contains the Go auth handler and its Go test, plus the JavaScript jobs and practice endpoints.
- `components/desk/` contains the workspace, lazy-loaded views and their shared controls. Reusable shadcn components live in `components/ui/`.
- `hooks/` connects React to browser history and URL state.
- `lib/` contains the browser API client, URL parsing, filters and shared utilities. Keep MongoDB, encryption and Notion access in `lib/server/`.
- `tests/` holds JavaScript tests and sample records in `fixtures/`.
- `scripts/` holds the one-time account migration.

## Deploy to Vercel

Import this repository as a Next.js project. Use the repository root, the default build command and the default output directory. Set both sensitive production variables using the values from your private local environment.

- `MONGODB_URI` connects to the MongoDB deployment containing the migrated account. Desk uses the `desk` database.
- `DESK_KEY` is the same 64-character hexadecimal encryption key used during migration. A different key cannot decrypt the existing Notion token.

Make sure MongoDB permits connections from your deployment. Deploy and sign in with your existing Desk login. The app uses the experimental Next.js Go route handler feature with Turbopack. The Go toolchain must be available during the build.

## Local development

Install Node.js 22.13 or newer, pnpm and Go 1.25.6 or newer. Set the same two variables in .env.local, run `pnpm install` and `pnpm dev`, then open http://127.0.0.1:4317. For production builds run `pnpm build` followed by `pnpm start`. Run `pnpm test` for offline checks.

### Integration tests

Set `DESK_TEST_MONGODB_URI` to a disposable MongoDB server, then run `pnpm test` and `go test -count=1 ./...`. Both suites skip database tests when this variable is absent. Each integration test creates and drops a randomly named database. The tests exercise overlapping practice saves with simulated Notion responses and the Go login, session and logout handlers with a test account.

## Account and sessions

The one-time local command `pnpm migrate` reads the legacy .desk.json file, creates the owner if absent, encrypts the Notion token with AES-256-GCM and verifies the saved account. This has already been run for the original installation. Do not upload either local file to Vercel. The server uses MongoDB for password verification and stores only hashes of random session identifiers. Sessions expire after 12 hours and logout revokes them.

## Sync

Refresh retrieves current records. Job edits update only Status. The saved view filters reflect the Notion configuration at build time. The default Visa filter is available separately from All jobs.

Practice uses the archive's dated level-two headings and top-level numbered problems, checkboxes and design, JavaScript and React prompts. Interview prep lists every parsed question across all dates. Search and filter by Pending, Needs revision or Done. The first status edit adds a linked Notion checkbox after the question. Desk uses an unchecked Practiced checkbox for Pending, an unchecked Needs revision checkbox for revision and a checked checkbox for Done. Existing Practiced checkboxes continue to work. If the question itself is a Notion checkbox, Desk uses its checked state and an orange background for revision. New archive formats or nested questions may require a parser update. If a save fails, refresh before retrying.

Practice saves use a MongoDB lock per question in `practiceLocks`. If another tab is already saving the same question, Desk returns HTTP 409. Wait for the first save to finish and refresh before retrying. A stopped function's lock can be reclaimed after 90 seconds.

The summary bars count items on the last 14 dates represented in the data. Jobs use Date Found and practice uses the set date. Hover over a bar for the date and count.

The dark interface uses shadcn/ui, Sonner, and React Bits SpotlightCard. See components/REACT-BITS-LICENSE.md.

## Bookmarking views

The application paths are `/applications/all`, `/applications/pipeline`, `/applications/follow-ups`, `/applications/ready-to-apply` and `/applications/visa`. Practice uses `/interview-prep`.

- `/applications/follow-ups?q=engineer&status=applied&sort=oldest&page=2`
- `/interview-prep?status=needs-revision&sort=question`

Opening a job adds `job`. Expanded questions each add an `open` ID. Default settings are omitted. The URL restores the visible tab after sign-in. Within the same browser tab, switching sections remembers each section's last view. Search edits are grouped until blur or Enter. Search text and IDs are visible in browser history and copied links. Access to live data still requires sign-in.
