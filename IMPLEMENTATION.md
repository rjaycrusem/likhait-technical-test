# Expense System: End-to-End Implementation Walkthrough

This document explains the work performed from the first repository review through Linux/Docker setup, failure diagnosis, ticket implementation, real-time synchronization, calendar visualization, testing, and pull-request delivery. It describes the code that is present in the final branch, including why each important decision was made and how data moves through the system.

For a beginner-oriented explanation of the TypeScript/TSX and Ruby/Rails syntax, read [`CODE_WALKTHROUGH.md`](CODE_WALKTHROUGH.md).

## Table of Contents

1. [Final Outcome](#final-outcome)
2. [Starting Point and Repository Architecture](#starting-point-and-repository-architecture)
3. [Chronological Implementation History](#chronological-implementation-history)
4. [Linux and Docker Infrastructure](#linux-and-docker-infrastructure)
5. [Database Initialization and Persistence](#database-initialization-and-persistence)
6. [Backend Application Logic](#backend-application-logic)
7. [Frontend Application Logic](#frontend-application-logic)
8. [Complete Data Flow](#complete-data-flow)
9. [Testing and Verification](#testing-and-verification)
10. [Changed-File Reference](#changed-file-reference)
11. [Pull-Request Organization](#pull-request-organization)
12. [Operations and Troubleshooting](#operations-and-troubleshooting)
13. [Limitations and Follow-Up Work](#limitations-and-follow-up-work)
14. [Rollback Notes](#rollback-notes)

## Final Outcome

The completed system now provides all ticketed behavior and the core behavior described in the README:

- **BUG-001:** expenses are ordered by the actual expense date from newest to oldest. Creation time and ID are deterministic tie breakers, and monthly filtering uses the expense date.
- **FEATURE-001:** categories are loaded from MySQL and users can create a custom category from the expense form. The new category is persisted, inserted into the sorted selector, and selected immediately.
- **BONUS-001:** new expense forms default to today. Future dates are blocked by the date input, rejected by custom frontend validation, and rejected authoritatively by the Rails model for both create and update operations.
- **README core behavior:** expenses are displayed in a monthly calendar grid and open History pages refresh uncached expense/category data every three seconds without manual page reloads.
- **Linux development:** `run-linux.sh` provides a repeatable Docker-based setup, lifecycle, test, lint, and build workflow.
- **Data safety:** Rails migrations and Rails seeds are now the authoritative database sources. Restarting the backend no longer replaces existing custom categories or expenses.
- **Accessibility:** dialogs, form labels, validation messages, focus handling, nested modal behavior, and calendar semantics were improved.

No new application-level dependency or database migration was needed for the tickets. The repository already contained the `categories` table, the `expenses.date` column, the category foreign key, and a unique category-name index.

## Starting Point and Repository Architecture

The repository was inspected before implementation. The important existing architecture was:

- **Backend:** Ruby 3.3.7, Rails 7.2 in API-only mode, Puma, Active Record, and RSpec.
- **Frontend:** React 18, TypeScript, Vite, and the repository's local `vibes` component library.
- **Database:** MySQL 8.0.
- **Transport:** JSON REST endpoints under `/api`.
- **Development environment:** Docker Compose with bind-mounted source directories.

The existing request path was already straightforward:

1. React calls functions in `frontend/src/services/api.ts`.
2. Rails routes the request to `Api::ExpensesController` or `Api::CategoriesController`.
3. Controllers use the `Expense` and `Category` Active Record models.
4. MySQL persists the data.
5. Controllers format compact JSON responses for React.

The repository contains no authentication, user, account, team, tenant, token, authorization, or ownership model. For that reason, the category endpoint follows the same public API boundary as the existing expense endpoints. Adding category-only authentication would have created an inconsistent and incomplete security model.

## Chronological Implementation History

### 1. Read the requirements and inspect the codebase

`TICKETS.md` and the supplied implementation prompt were treated as the functional source of truth. The models, migrations, controllers, routes, frontend form flow, History page, Docker configuration, tests, and existing Vibes components were inspected before editing.

The review established that categories were already persistent in Rails/MySQL even though the frontend still used a hardcoded category constant. This avoided an unnecessary new table or migration.

### 2. Align setup with the README and add a Linux runner

The original startup instructions required several manual Docker commands and were fragile on Linux/WSL. `run-linux.sh` was added to centralize setup and verification. The README was expanded with Docker and manual setup instructions, URLs, commands, database operations, environment variables, API routes, testing, and contribution guidance.

### 3. Fix the backend image build

The backend image failed during `bundle install` with:

```text
Gem::Ext::BuildError
psych-5.3.1
checking for yaml.h... no
yaml.h not found
```

`psych` is a native Ruby extension and needs the libyaml development header. The slim Ruby image did not contain it. The backend Dockerfile was updated to install `libyaml-dev` and `pkg-config`, allowing the extension's `extconf.rb` script to locate `yaml.h` and build the gem.

The Bundler path was also moved from the bind-mounted application directory (`vendor/bundle`) to `/usr/local/bundle`, which is backed by a Linux Docker named volume. This prevents Linux gems/native extensions from being mixed with files generated on Windows or another host platform.

### 4. Fix the frontend Rollup native-module failure

The frontend container later failed with:

```text
Cannot find module '@rollup/rollup-linux-x64-musl'
```

The frontend image uses Alpine Linux, which uses musl libc. Rollup selects a platform-specific optional native package at install time. Reusing an incomplete or host-generated `node_modules` directory omitted the Linux musl package.

The fix has three parts:

- run `npm ci --include=optional` in the image and at container startup;
- keep `/app/node_modules` in the `frontend_node_modules` Docker volume rather than the Windows bind mount;
- regenerate the lockfile so the platform-specific optional dependency metadata is present.

This lets npm install the correct Rollup/esbuild binaries for the actual container platform.

### 5. Fix shell-script portability

The backend emitted an invalid Bash option error during startup. The entrypoint was made portable by changing the combined `#!/bin/bash -e` shebang into:

```bash
#!/usr/bin/env bash

set -e
```

`.gitattributes` forces LF endings for shell scripts, Dockerfiles, backend executables, and Compose configuration. This prevents Windows CRLF characters from becoming part of a shebang or command argument inside Linux containers.

### 6. Fix database ownership and startup

MySQL and the frontend could be healthy while the backend was absent, causing browser requests to fail with `Failed to fetch` and `curl` to port 3000 to fail.

The original `db/init.sql` attempted to define its own tables and sample rows. That schema disagreed with the Rails migrations: most importantly, the legacy expenses definition did not match the Rails `date`-based model. The bootstrap file was reduced to database creation and test-user grants. Rails migrations and `backend/db/seeds.rb` are now the only schema/data authorities.

The backend Compose command now waits for a healthy MySQL service, installs gems, runs migrations, runs safe/idempotent seeds, and then replaces the shell process with Puma/Rails using `exec`.

### 7. Implement category creation

The hardcoded frontend list was removed. The Rails category model/controller were extended, `POST /api/categories` was exposed, and React was changed to load category records with IDs. An accessible nested category dialog was added inside the expense dialog.

### 8. Implement expense ordering and correct month filtering

The authoritative ordering moved into an Active Record scope. The API now orders by `date`, then `created_at`, then `id`, all descending. The year/month query now filters `expenses.date` rather than `created_at`.

### 9. Implement future-date prevention

The form defaults to the user's local current date and uses an input `max`. Custom form validation catches manually entered values, and the Rails model independently rejects future dates using `Date.current`.

### 10. Implement no-reload synchronization

The first requirement was to update the current page after a mutation. Testing with two simultaneous views exposed that another open page still needed a reload. The final implementation uses the README-specified three-second polling interval, immediate local refreshes, cross-tab storage notifications, focus/visibility refreshes, uncached requests, and stale-response protection.

WebSockets were intentionally not introduced. They would require a persistent connection protocol, server broadcasting, reconnect behavior, and more infrastructure for a requirement that explicitly accepts periodic three-second refreshes.

### 11. Add the calendar visualization

The History page originally displayed only summary/table views. `MonthlyExpenseCalendar` was added to produce a real month grid, group expenses by calendar day, calculate daily totals, preview transactions, highlight today, and retain the detailed edit/delete table below it.

### 12. Verify, split, and publish the work

The completed work was split into a stacked branch/PR series so infrastructure, feature, bug fix, bonus, and README behavior remain reviewable separately. `./run-linux.sh check` was run against each exact branch state before opening the PRs.

The branches were initially published with a different prefix. When they were renamed to the requested `rjaycrusem/` prefix, GitHub closed the original PRs because their head references disappeared. Replacement PRs were created using the renamed branches; no code or commit content was lost.

## Linux and Docker Infrastructure

### `run-linux.sh`

`run-linux.sh` is the repository-level command interface.

The script begins with `set -euo pipefail`:

- `-e` stops after a failed command;
- `-u` treats missing variables as errors;
- `pipefail` makes a pipeline fail when any command in it fails.

It calculates `ROOT_DIR` from the script's location and changes into that directory. This means commands work even when the script is invoked from another directory.

The `compose()` helper prefers modern `docker compose` but falls back to the legacy `docker-compose` executable. Before doing any Docker work, the script checks both that `docker` exists and that `docker info` can reach the daemon.

Supported commands are:

| Command | Logic |
| --- | --- |
| `./run-linux.sh` | Runs `docker compose up --build` in the foreground. |
| `./run-linux.sh --detach` | Builds and starts the stack in the background. |
| `./run-linux.sh logs` | Follows logs from the Compose project. |
| `./run-linux.sh stop` | Stops containers without deleting data volumes. |
| `./run-linux.sh reset` | Confirms, deletes project volumes, rebuilds, and starts again. |
| `./run-linux.sh migrate` | Runs Rails migrations in the backend container. |
| `./run-linux.sh test` | Prepares the isolated test database and runs RSpec. |
| `./run-linux.sh lint` | Runs RuboCop in the backend container. |
| `./run-linux.sh build` | Runs the TypeScript/Vite production build. |
| `./run-linux.sh check` | Runs RSpec, RuboCop, and the frontend build in order. |

`prepare_test_database()` creates `expense_system_test`, grants it to `expense_user`, and runs `rails db:test:prepare` under `RAILS_ENV=test`. This makes the check repeatable even when a MySQL volume was created before the test database existed.

### Backend image

`backend/Dockerfile` now:

- installs the compiler, MySQL client/development headers, `libyaml-dev`, and `pkg-config`;
- installs gems into `/usr/local/bundle`;
- precompiles Bootsnap data;
- invokes Rails through `bundle exec`;
- exposes port 3000 and binds Rails to `0.0.0.0`.

`backend/Gemfile.lock` includes the `x86_64-linux` platform and Linux Nokogiri package and records Bundler 2.6.9, matching the container install.

`backend/.dockerignore` excludes `.bundle` and `vendor/bundle`, preventing host Bundler state from being copied into the image.

### Frontend image

`frontend/Dockerfile` uses `npm ci --include=optional`. `npm ci` installs the exact lockfile and removes arbitrary dependency drift; `--include=optional` ensures Rollup's platform binary is included.

`frontend/package-lock.json` was regenerated to include the Linux/musl optional packages required in the Alpine container. No new application feature library was added.

### Compose design

`docker-compose.yml` defines three services:

- `db`: MySQL 8.0 with a persistent `mysql_data` volume and a health check;
- `backend`: Rails on port 3000, dependent on healthy MySQL;
- `frontend`: Vite on port 5173, configured to call `http://localhost:3000` from the browser.

The dependency volumes are intentionally separate from source bind mounts:

- `backend_gems:/usr/local/bundle` stores Linux Ruby gems;
- `frontend_node_modules:/app/node_modules` stores Linux Node packages;
- `backend_tmp:/rails/tmp` isolates Rails PID/cache data;
- `mysql_data:/var/lib/mysql` stores the database.

The Compose `version` key was removed because Compose v2 ignores it and warns that it is obsolete.

### WSL file watching

`frontend/vite.config.ts` enables watcher polling every 500 milliseconds. Windows/WSL bind mounts do not always forward native filesystem change events into a Linux container, so polling makes Vite hot reload reliable.

## Database Initialization and Persistence

### Bootstrap versus migrations

`db/init.sql` now does only the work that must happen before Rails can connect:

- ensure `expense_system_development` exists;
- ensure `expense_system_test` exists;
- grant the test database to `expense_user`.

Table definitions remain in Rails migrations. This eliminates two competing schema definitions.

MySQL runs `/docker-entrypoint-initdb.d/init.sql` only when the data directory is first created. Editing `init.sql` does not retroactively change an existing Docker volume. When old incompatible schema/data can be discarded, `./run-linux.sh reset` recreates the volume; otherwise Rails migrations should be used so data is preserved.

### Idempotent seeds

`backend/db/seeds.rb` uses `Category.find_or_create_by!` for the ten default categories. Running the seed multiple times does not create duplicates.

Sample expenses are generated only when `Expense.none?` is true. This matters because the backend runs `db:seed` at startup: existing user-created expenses and custom categories must survive container restarts.

## Backend Application Logic

### Category model

`backend/app/models/category.rb` reuses the existing category table and relationship:

```ruby
has_many :expenses, dependent: :destroy
before_validation :normalize_name

validates :name,
  presence: true,
  length: { maximum: 100 },
  uniqueness: { case_sensitive: false }
```

`normalize_name` strips leading and trailing whitespace before validation. Therefore `"  Pet Care  "` is stored as `"Pet Care"`, and a later `" pet care "` is treated as the same logical name.

There are two uniqueness layers:

1. Rails provides a friendly validation message before insertion.
2. The existing MySQL unique index remains authoritative during concurrent requests.

The database uses a case-insensitive utf8mb4 collation, and the model explicitly requests case-insensitive validation so both layers agree.

### Category controller and endpoint

`backend/config/routes.rb` exposes both `index` and `create` for categories. The API contracts are:

```text
GET  /api/categories
POST /api/categories
```

`GET` returns categories ordered alphabetically. `POST` accepts:

```json
{
  "category": {
    "name": "Pet Care"
  }
}
```

On success it returns HTTP 201 with `{ "id": ..., "name": "Pet Care" }`. On validation failure it returns HTTP 422 with `{ "errors": [...] }`.

`Api::CategoriesController#create` also rescues `ActiveRecord::RecordNotUnique`. This closes the race between "uniqueness check passed" and "another request inserted the same name first." The race is converted into the same `Name has already been taken` response rather than an unhandled 500 error.

### Expense ordering and month filtering

The ordering rule belongs in `backend/app/models/expense.rb`:

```ruby
scope :recent_first, -> { order(date: :desc, created_at: :desc, id: :desc) }
```

The fields have distinct purposes:

1. `date DESC` implements the business meaning: newest expense date first.
2. `created_at DESC` orders expenses entered on the same expense date.
3. `id DESC` gives stable output when both date and timestamp are equal.

`Api::ExpensesController#index` uses `Expense.includes(:category).recent_first`. `includes(:category)` prevents an N+1 query while formatting category names.

When `year` and `month` are present, the controller calculates the first and last date of that month and applies:

```ruby
expenses.where(date: start_date..end_date)
```

The original code filtered `created_at`, which could show a June receipt in July merely because it was entered in July. Filtering and ordering now use the same displayed business date.

The backend returns the full ordered monthly collection. The frontend table paginates that collection in memory, so all table pages inherit the server's deterministic order without a second sort.

### Expense response and category IDs

`format_expense` now includes both:

- `category_id`: used by the edit form's selector value;
- `category`: used as the human-readable table/calendar label.

The amount is serialized as a JSON number with `amount.to_f`, and dates are serialized as `YYYY-MM-DD` strings.

### Future-date validation

The server rule is implemented in the `Expense` model so every Rails persistence path receives it:

```ruby
validates :date, presence: true
validate :date_cannot_be_in_future

def date_cannot_be_in_future
  return if date.blank? || date <= Date.current

  errors.add(:date, "cannot be in the future")
end
```

`Date.current` uses the Rails application timezone and compares calendar dates rather than arbitrary UTC timestamps. Today and historical dates are valid. Tomorrow is invalid.

Because `create` and `update` both call Active Record validation, a caller cannot bypass the rule by manually posting JSON or changing an existing expense to a future date.

## Frontend Application Logic

### Type model

`frontend/src/types.ts` defines the API/form boundary explicitly:

- `Expense.category_id` is a number from Rails;
- `Category` has numeric `id` and string `name`;
- `ExpenseFormData.categoryId` is a string because HTML select values are strings.

The API service converts the select value to a number only when building the Rails payload. This keeps DOM/form state natural while preserving the backend contract.

### API service

`frontend/src/services/api.ts` reads `VITE_API_URL`, defaults to `http://localhost:3000`, removes a trailing slash, and appends `/api`. This supports Docker defaults and configurable deployments without hardcoding every endpoint.

`apiError()` attempts to read either `errors: string[]` or `error: string` from a failed JSON response. If the response is not JSON, it returns an operation-specific fallback. Forms therefore show backend validation messages instead of only `Failed to fetch` or a generic failure.

Expense/category reads include both a timestamp query and `{ cache: "no-store" }`. The timestamp makes every polling URL unique; `no-store` asks the browser not to reuse a cached response.

Expense writes translate camelCase form data into Rails parameters:

```typescript
{
  description: data.description,
  amount: data.amount,
  category_id: Number(data.categoryId),
  date: data.date,
}
```

The update function includes only fields whose values are not `undefined`, allowing partial updates without accidentally overwriting omitted values.

### Expense form state and validation

`frontend/src/hooks/useExpenseForm.ts` owns form state, client validation, loading state, and submission errors.

`initialFormData()` uses nullish coalescing (`??`). A supplied edit value is preserved; only an absent new-expense date defaults to `formatDate(new Date())`.

Client validation checks:

- amount exists and is greater than zero;
- trimmed description is not empty;
- a category ID is selected;
- a date exists;
- the `YYYY-MM-DD` date is not after local today.

ISO date strings in the same `YYYY-MM-DD` shape can be compared lexicographically, so the future-date check is deterministic without converting through UTC.

When a field changes, its field error and the previous server submission error are cleared. During submission the button is disabled. On failure, the entered values remain available for correction. On success, the form returns to its initial create/edit state.

`ExpenseForm` also sets the date input's `max` to local today. This improves normal date-picker UX, while the custom validation still handles a manually modified DOM request.

### Dynamic category form

`frontend/src/components/CategoryForm.tsx` maintains category name, error, and request state. It:

- rejects a whitespace-only name immediately;
- limits input to the schema's 100-character maximum;
- disables submit/cancel while the request is running;
- preserves the name after server failure;
- displays the backend error next to the input.

`ExpenseForm` builds selector options from `Category[]` rather than a constant. Clicking **Add Category** opens a nested `Modal`. A successful category request returns the new record, calls `handleChange("categoryId", id)`, and closes only the category modal. The surrounding expense form remains open and the new category is already selected.

`frontend/src/constants/categories.ts` was removed because a hardcoded list would diverge from persistent custom categories.

### History page state

`frontend/src/pages/HistoryPage.tsx` is the coordination layer. It owns:

- the selected year/month;
- the monthly expense collection;
- the shared category collection;
- initial loading state;
- Add Expense modal state.

The year/month are initialized from URL query parameters and written back when navigation changes. All summary, calendar, and table calculations consume the same monthly expense array, keeping totals and rows consistent.

### Stale-response protection

Polling and month navigation can produce overlapping requests. `expenseRequestId` and `categoryRequestId` are incrementing sequence counters.

Each fetch records its own ID. It updates state only when its ID still equals the latest counter. Example:

1. July request starts with ID 10.
2. User switches to August; request ID 11 starts.
3. August finishes and updates state.
4. Slow July request finishes, sees that 10 is not 11, and is ignored.

Without this guard, a slow older response could replace the currently selected month's data.

When a new category is created, `categoryRequestId.current` is incremented before local state is updated. That invalidates any earlier category fetch that might otherwise finish later and remove the newly inserted category from the selector.

### Three-second polling and immediate synchronization

`frontend/src/utils/dataSync.ts` defines:

```typescript
export const DATA_REFRESH_INTERVAL_MS = 3000;
```

`HistoryPage` uses separate `expenseRefreshInProgress` and `categoryRefreshInProgress` flags. If one expense poll is still running, the next expense tick is skipped instead of creating a growing request queue. Categories have an independent flag, so a slow category request does not block expense refreshes and vice versa.

Refreshes are triggered by:

- initial page load;
- successful create/update/delete in the current page;
- a three-second interval;
- browser window focus;
- the document becoming visible again;
- a `storage` event published by another same-origin tab.

`publishDataChange()` writes a message containing the resource, timestamp, and random nonce to localStorage. The nonce guarantees that repeated changes still produce a new storage value. Browsers fire the storage event in other same-origin tabs, not in the tab that performed the write, which is why the current tab also calls `fetchExpenses(false)` directly.

If localStorage is unavailable, the code logs a warning and polling remains the fallback. Effect cleanup removes the interval, focus listener, visibility listener, and storage subscription when dependencies change or the component unmounts.

### Calendar algorithm

`frontend/src/components/MonthlyExpenseCalendar.tsx` renders the selected month without requesting a second dataset.

The grid calculation is:

```typescript
const firstWeekday = new Date(year, month - 1, 1).getDay();
const daysInMonth = getDaysInMonth(year, month);
const occupiedCells = firstWeekday + daysInMonth;
const trailingCells = (7 - (occupiedCells % 7)) % 7;
```

- `firstWeekday` determines the number of leading empty cells.
- `daysInMonth` creates one real cell per calendar day.
- `trailingCells` fills the last week to seven columns.

Expenses are grouped with `expense.date.slice(8, 10)` rather than `new Date(expense.date).getDate()`. The API date is already an ISO calendar date; slicing the day avoids UTC/local timezone shifts that can move a date to the previous day.

For every day, the component:

- sums `Number(expense.amount)` for the daily total;
- displays up to three transactions;
- reports remaining rows as `+N more`;
- shows category emojis and formatted amounts;
- highlights today only when the selected month/year is current.

The calendar has `role="grid"`, weekday column headers, grid cells, and descriptive `aria-label` text containing weekday, date, transaction count, and daily total. It has a minimum width and horizontal overflow so seven usable columns are retained on smaller screens.

### Detailed table and mutations

`CalendarExpenseTable` keeps the existing detailed view below the calendar and paginates ten records at a time. Edit forms initialize `categoryId` from the new `expense.category_id` response field.

After update or delete, the table calls `onExpenseUpdated()`. `HistoryPage` publishes the expense change and reloads the selected month, so the summary, calendar, total, and table update from one authoritative response.

### Dialog and control accessibility

`frontend/src/vibes/Modal.tsx` now provides:

- `role="dialog"` and `aria-modal="true"`;
- a generated title ID connected through `aria-labelledby`;
- focus placement on the first usable form control;
- focus restoration to the previously focused element;
- Tab/Shift+Tab focus trapping;
- Escape handling with propagation stopped, important for nested dialogs;
- overlay-click cancellation;
- body scroll locking while open;
- an accessible close-button label.

`TextField` and `SelectBox` generate stable IDs, connect labels with `htmlFor`, mark invalid controls with `aria-invalid`, and connect error text through `aria-describedby`. Validation is communicated with text, not color alone.

## Complete Data Flow

```mermaid
flowchart LR
    user["User action"] --> form["ExpenseForm or CategoryForm"]
    form --> api["frontend/src/services/api.ts"]
    api --> controller["Rails API controllers"]
    controller --> model["Expense or Category model"]
    model --> mysql["MySQL"]
    mysql --> controller
    controller --> api
    api --> history["HistoryPage state"]
    history --> summary["Category breakdown and total"]
    history --> calendar["Monthly calendar"]
    history --> table["Detailed expense table"]
    form --> signal["Immediate refresh and storage signal"]
    poll["3-second polling/focus/visibility"] --> api
    signal --> api
```

### Creating a category

1. User opens Add Expense and then Add Category.
2. `CategoryForm` validates nonblank input.
3. `createCategory(name)` sends `POST /api/categories`.
4. `Category#normalize_name` strips whitespace.
5. Rails validates presence, length, and case-insensitive uniqueness.
6. MySQL's unique index remains the concurrency authority.
7. Rails returns the created ID/name.
8. `HistoryPage` invalidates old category requests and inserts the new record alphabetically.
9. `ExpenseForm` selects the returned ID and closes the category dialog.
10. Other tabs receive a category-change signal or see it on their next poll.

### Creating an expense

1. `useExpenseForm` validates amount, description, category, and date.
2. `createExpense` converts `categoryId` to `category_id` and sends JSON.
3. The Rails controller permits the expected fields.
4. `Expense` rejects a missing/future date.
5. Rails returns formatted expense JSON on success or error messages on failure.
6. The current modal closes only after success.
7. History refreshes the selected month and publishes an expense signal.
8. Summary, calendar, and table rerender from the refreshed array.

### Loading history

1. History determines year/month from URL state.
2. `getExpenses(year, month)` sends an uncached request.
3. Rails filters on `expenses.date` within the month.
4. `recent_first` applies date, creation-time, and ID ordering.
5. The response includes category ID and name.
6. The latest request ID is allowed to replace state.
7. The same state feeds category totals, calendar cells, and table pagination.

## Testing and Verification

### Test support and factories

`backend/spec/rails_helper.rb` includes `FactoryBot::Syntax::Methods`, allowing concise `create(:expense)` and `build(:category)` calls.

The category factory uses a sequence so uniqueness validation does not cause unrelated collisions. The expense factory supplies a valid category and current date matching the real schema.

### Category model/request coverage

The category specs cover:

- trimming surrounding whitespace;
- required names;
- 100-character maximum length;
- exact and case-variant duplicates;
- alphabetical GET results;
- successful persisted creation and response payload;
- blank and normalized duplicate request errors;
- simulated database unique-index races.

### Expense model/request coverage

The expense specs cover:

- today accepted;
- a past date accepted;
- a future date rejected;
- expense date taking priority over creation time;
- deterministic same-date ordering by creation time and ID;
- month filtering by expense date across creation-time boundaries;
- manually posted future create rejected;
- future-date update rejected without changing the stored date.

One existing API contract is intentionally documented by its tests: the Rails model currently permits negative amounts and blank descriptions even though the React form rejects them. That behavior was not silently changed outside the requested tickets; it is listed as follow-up work below.

### Commands and actual results

Every published branch ran the repository-mandated command:

```bash
./run-linux.sh check
```

The command prepares the test database, runs RSpec, runs RuboCop, and runs `tsc && vite build`.

| Branch scope | RSpec | RuboCop | Frontend build |
| --- | --- | --- | --- |
| Linux/Docker foundation | 7 examples, 0 failures | 31 files, no offenses | passed, 53 modules |
| FEATURE-001 category management | 17 examples, 0 failures | 31 files, no offenses | passed, 53 modules |
| BUG-001 expense ordering | 19 examples, 0 failures | 31 files, no offenses | passed, 53 modules |
| BONUS-001 future dates | 25 examples, 0 failures | 31 files, no offenses | passed, 53 modules |
| Calendar/realtime/docs | 25 examples, 0 failures | 31 files, no offenses | passed, 55 modules |

`git diff --check` also passed. The frontend repository has no separate automated test or lint script; TypeScript validation is performed by `npm run build` before Vite bundles the app.

### Manual verification performed

- Confirmed Docker could build the native Ruby gems after adding libyaml headers.
- Confirmed the Alpine frontend installed the correct Rollup musl package.
- Confirmed MySQL became healthy and Rails listened on port 3000.
- Confirmed all ten seeded categories loaded from the API.
- Created a custom category and confirmed it was selected immediately.
- Confirmed blank and duplicate category errors remained visible in the dialog.
- Created, edited, and deleted expenses and confirmed totals/table rows refreshed.
- Used two simultaneous History views and confirmed one view updated without a hard reload after a mutation in the other.
- Confirmed the calendar placed expenses on the correct days and calculated daily totals.
- Confirmed the temporary verification data was removed afterward.

## Changed-File Reference

### Infrastructure and documentation

| File | Purpose |
| --- | --- |
| `.gitattributes` | Forces Linux-safe LF endings for scripts and container files. |
| `.gitignore` | Ignores backend Bundler output and generated coverage/status files. |
| `README.md` | Documents setup, runner commands, tests, database operations, environment variables, API routes, behavior, and contribution workflow. |
| `IMPLEMENTATION.md` | Provides this end-to-end implementation and maintenance report. |
| `CODE_WALKTHROUGH.md` | Teaches the implemented TypeScript/TSX and Ruby/Rails code block by block for new developers. |
| `run-linux.sh` | Supplies the one-command Linux/Docker lifecycle and complete check. |
| `docker-compose.yml` | Stabilizes service readiness, commands, and named dependency/tmp volumes. |
| `backend/Dockerfile` | Adds native build headers and a container-safe Bundler path. |
| `backend/.dockerignore` | Excludes host Bundler state from image builds. |
| `backend/Gemfile.lock` | Records Linux platform packages and Bundler 2.6.9. |
| `backend/bin/docker-entrypoint` | Uses a portable Bash entrypoint and explicit error behavior. |
| `frontend/Dockerfile` | Uses reproducible installs including optional native packages. |
| `frontend/package-lock.json` | Records Linux/musl Rollup and esbuild optional packages. |
| `frontend/vite.config.ts` | Enables bind-mount file watcher polling. |
| `frontend/src/vite-env.d.ts` | Supplies Vite environment typings. |

### Backend and database

| File | Purpose |
| --- | --- |
| `db/init.sql` | Creates development/test databases and test grants only. |
| `backend/db/seeds.rb` | Makes default categories and sample-data creation idempotent/non-destructive. |
| `backend/app/models/category.rb` | Normalizes and validates category names. |
| `backend/app/models/expense.rb` | Adds deterministic ordering and future-date validation. |
| `backend/app/controllers/api/categories_controller.rb` | Lists/creates categories and handles validation/race errors. |
| `backend/app/controllers/api/expenses_controller.rb` | Filters/orders by expense date and returns category IDs. |
| `backend/config/routes.rb` | Enables category creation. |

### Frontend

| File | Purpose |
| --- | --- |
| `frontend/src/types.ts` | Defines category and category-ID contracts. |
| `frontend/src/services/api.ts` | Centralizes configurable, uncached API reads and typed writes/errors. |
| `frontend/src/hooks/useExpenseForm.ts` | Owns create/edit initialization, validation, loading, and server errors. |
| `frontend/src/components/CategoryForm.tsx` | Implements the category dialog form. |
| `frontend/src/components/ExpenseForm.tsx` | Uses live categories, nests category creation, and constrains dates. |
| `frontend/src/components/CalendarExpenseTable.tsx` | Passes live categories into edit forms and refreshes after mutations. |
| `frontend/src/components/MonthlyExpenseCalendar.tsx` | Implements the monthly grid and daily aggregation. |
| `frontend/src/pages/HistoryPage.tsx` | Coordinates month state, categories, expenses, polling, synchronization, and views. |
| `frontend/src/utils/dataSync.ts` | Defines three-second polling timing and cross-tab notifications. |
| `frontend/src/vibes/Modal.tsx` | Adds accessible dialog and focus behavior. |
| `frontend/src/vibes/TextField.tsx` | Associates labels/errors with inputs. |
| `frontend/src/vibes/SelectBox.tsx` | Associates labels/errors with selects. |
| `frontend/src/constants/categories.ts` | Removed because categories are now API-owned. |

### Tests

| File | Purpose |
| --- | --- |
| `backend/spec/rails_helper.rb` | Enables FactoryBot shorthand. |
| `backend/spec/factories/categories.rb` | Produces unique valid categories. |
| `backend/spec/factories/expenses.rb` | Produces schema-valid expenses with categories/dates. |
| `backend/spec/models/category_spec.rb` | Tests category normalization and validation. |
| `backend/spec/models/expense_spec.rb` | Tests date boundaries. |
| `backend/spec/requests/api/categories_spec.rb` | Tests category list/create API behavior. |
| `backend/spec/requests/api/expenses_spec.rb` | Tests ordering, filtering, serialization, and date enforcement. |

## Pull-Request Organization

The active PR stack uses the requested `rjaycrusem/` branch prefix:

1. Infrastructure: https://github.com/rjaycrusem/likhait-technical-test/pull/6
2. FEATURE-001: https://github.com/rjaycrusem/likhait-technical-test/pull/7
3. BUG-001: https://github.com/rjaycrusem/likhait-technical-test/pull/8
4. BONUS-001: https://github.com/rjaycrusem/likhait-technical-test/pull/9
5. Calendar/realtime requirements: https://github.com/rjaycrusem/likhait-technical-test/pull/10

They are stacked in that order. Each PR description records behavior, design decisions, automated coverage, manual verification, and its dependency on the preceding branch. Merge in order from #6 through #10, or retarget each next PR to `main` after its predecessor is merged.

## Operations and Troubleshooting

### Start the application

```bash
chmod +x run-linux.sh
./run-linux.sh --detach
./run-linux.sh logs
```

Open:

- frontend: `http://localhost:5173`;
- backend API: `http://localhost:3000/api`;
- Rails health endpoint: `http://localhost:3000/up`.

### Inspect service state

```bash
docker compose ps
docker compose logs --tail=200 backend
docker compose logs --tail=200 frontend
docker compose logs --tail=200 db
```

### If the browser shows `Failed to fetch`

This message means the browser did not receive a usable HTTP response. Check backend availability first:

```bash
curl -i http://localhost:3000/up
curl -i http://localhost:3000/api/categories
```

If these fail, the problem is backend/container/database startup rather than the modal itself.

### If Rollup's musl package is missing

The repository now installs optional dependencies and isolates container `node_modules`. Recreate the frontend dependency volume if an older volume still contains a bad install:

```bash
./run-linux.sh reset
```

This deletes all project volumes, including MySQL data. If database data must be preserved, remove/recreate only the frontend node_modules volume using Docker volume commands instead.

### If `yaml.h` is missing

Rebuild the backend image so the updated Dockerfile installs `libyaml-dev` and `pkg-config`:

```bash
docker compose build --no-cache backend
```

### If MySQL is healthy but Rails is down

Inspect backend logs, then run migrations/seeds explicitly:

```bash
docker compose exec backend bundle exec rails db:migrate
docker compose exec backend bundle exec rails db:seed
```

For a disposable incompatible development database, use `./run-linux.sh reset`. Do not reset when the data must be retained.

## Limitations and Follow-Up Work

- **No authentication or ownership:** all expense/category endpoints follow the repository's existing public API. A future identity project should protect and scope both resources consistently.
- **Server-side amount/description rules:** React rejects nonpositive amounts and blank descriptions, but the existing Rails model does not. Server validation should be added in a separate behavior change with migration/data compatibility review if required.
- **Frontend automated tests:** no frontend test runner is configured. The production TypeScript build and manual browser checks cover the frontend currently; component/integration tests would be a useful follow-up.
- **Polling trade-off:** each open History view makes expense and category reads every three seconds. This is deliberately simple and matches the README, but a larger multi-user deployment may prefer conditional requests, server-sent events, or WebSockets.
- **Timezone configuration:** Rails uses `Date.current`, but the repository does not define a custom `Time.zone`. A deployment should configure the intended business timezone explicitly.
- **API error presentation outside forms:** create/edit forms show backend errors, while delete failures still use a browser alert. A unified notification component would improve consistency.

## Rollback Notes

No new schema migration was added. Existing migrations remain the schema authority.

Application rollback consists of reverting the relevant model, controller, route, frontend, seed, Docker, and documentation commits. The `db/init.sql` change affects only newly initialized MySQL volumes; it does not rewrite an existing database.

The safe merge/rollback boundaries are the five PRs listed above. Because they are stacked, reverse the merge order when rolling back the entire series: calendar/realtime, future-date bonus, ordering fix, category feature, then infrastructure.
