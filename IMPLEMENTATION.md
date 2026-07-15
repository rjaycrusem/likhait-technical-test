# Expense Tickets Implementation

## Overview

Expense History now loads expenses by expense date from newest to oldest, with deterministic tie breakers. Expense forms load categories from the API and provide an accessible Add Category dialog that persists, inserts, and selects a new category immediately. Expense dates default to the user's local current date and cannot be submitted after today; the Rails model independently enforces the same rule for create and update operations.

## Architecture and Existing Patterns

- The backend is a Rails 7.2 API application. `Expense` and `Category` are Active Record models, and JSON endpoints live under `Api::*Controller` classes.
- The frontend is React 18 with TypeScript and Vite. Data access remains in `frontend/src/services/api.ts`, form state remains in `useExpenseForm`, and UI reuses the local Vibes components.
- Categories already had a persistent `categories` table, a foreign-key relationship from expenses, a 100-character column limit, and a unique MySQL index created by `20260218000001_create_categories.rb`. No new category table or schema replacement was needed.
- The MySQL schemas use a case-insensitive `utf8mb4` collation. The model also declares case-insensitive uniqueness so validation behavior matches the database constraint.
- The application has no user, account, session, token, authorization, or tenant model. The new category endpoint therefore follows the existing public API boundary. Rails runs in API-only mode and the repository has no CSRF mechanism to extend.
- Rails' `Date.current` is used for the server calendar boundary. It follows the application's `Time.zone`; the repository does not override Rails' default zone.

## Files Changed

### Backend

- `backend/app/models/expense.rb`: adds the `recent_first` scope and authoritative current-or-past date validation.
- `backend/app/models/category.rb`: trims category names and validates presence, length, and case-insensitive uniqueness.
- `backend/app/controllers/api/expenses_controller.rb`: uses expense-date filtering and ordering and includes `category_id` in responses.
- `backend/app/controllers/api/categories_controller.rb`: adds category creation, the compact category response shape, validation responses, and unique-index race handling.
- `backend/config/routes.rb`: exposes `POST /api/categories` alongside the existing index route.
- `backend/db/seeds.rb`: makes predefined category seeding idempotent and avoids deleting or regenerating existing expenses, so custom data survives Docker restarts.

### Frontend

- `frontend/src/components/CategoryForm.tsx`: adds the focused category-name form, loading guard, cancellation, and inline errors.
- `frontend/src/components/ExpenseForm.tsx`: loads category options by ID, places Add Category beside the selector, selects newly created categories, constrains dates, and displays submission errors.
- `frontend/src/components/CalendarExpenseTable.tsx`: supplies live categories to edit forms and initializes edits with `category_id`.
- `frontend/src/components/MonthlyExpenseCalendar.tsx`: renders the selected month as a weekday-aligned calendar grid with daily totals, transaction previews, current-day highlighting, and overflow summaries.
- `frontend/src/hooks/useExpenseForm.ts`: defaults new dates to local today, rejects future dates, preserves explicit initial values, and exposes server submission errors.
- `frontend/src/pages/HistoryPage.tsx`: owns the shared category list, loads it from the backend, and updates it after creation.
- `frontend/src/services/api.ts`: adds `createCategory`, uses category IDs directly for expense writes, reads `VITE_API_URL`, and surfaces backend validation messages.
- `frontend/src/types.ts`: adds the `Category` type and category identifiers to expense/form data.
- `frontend/src/utils/dataSync.ts`: notifies other tabs about expense/category mutations and defines the fallback refresh interval used for separate browser sessions.
- `frontend/src/vibes/Modal.tsx`: adds dialog semantics, labelled titles, focus placement/restoration, focus trapping, nested Escape behavior, and an accessible close button.
- `frontend/src/vibes/TextField.tsx` and `frontend/src/vibes/SelectBox.tsx`: associate labels and validation messages with their controls.
- `frontend/src/vite-env.d.ts`: supplies Vite environment types for TypeScript.
- `frontend/src/constants/categories.ts`: removed because categories now come from the persistent API rather than a hardcoded frontend list.

### Database Bootstrap

- `db/init.sql`: removes the competing legacy table/seed definitions and leaves Rails migrations and `db/seeds.rb` as the authoritative schema and data sources. This prevents fresh Docker databases from receiving the obsolete expenses table that lacked the `date` column.

### Tests

- `backend/spec/models/category_spec.rb`: covers trimming, blank names, length, and case-variant duplicates.
- `backend/spec/models/expense_spec.rb`: covers today, past, and future expense dates.
- `backend/spec/requests/api/categories_spec.rb`: covers creation payloads, persistence, normalization, blank and duplicate errors, case variants, and database race errors.
- `backend/spec/requests/api/expenses_spec.rb`: covers response category IDs, date-first ordering, both deterministic tie breakers, expense-date month filtering, valid dates, manually posted future dates, and future-date updates.
- `backend/spec/factories/categories.rb` and `backend/spec/factories/expenses.rb`: update factories to match the current schema and provide unique valid records.

### Documentation

- `IMPLEMENTATION.md`: records the implemented architecture, behavior, verification, and operational notes.

## BUG-001: Expense Ordering

`Expense.recent_first` applies `date DESC, created_at DESC, id DESC`. `Api::ExpensesController#index` uses this scope before rendering the response, so the frontend's in-memory pagination receives an already ordered collection. The same endpoint now filters selected months with `where(date: start_date..end_date)` instead of `created_at`, keeping month filtering consistent with the displayed expense date.

There are no separate search or export paths in this repository. Query-layer ordering avoids duplicate client sorting and ensures an older receipt created recently is placed according to its actual expense date.

## FEATURE-001: Category Creation

The existing `Category` model and table are reused. No schema migration is required: the table already limits names to 100 characters and has a unique index under the case-insensitive MySQL collation.

`POST /api/categories` accepts `{ "category": { "name": "..." } }` and returns `{ "id": ..., "name": "..." }` with HTTP 201. `Category#normalize_name` strips surrounding whitespace before presence, length, and case-insensitive uniqueness validation. The controller returns the normal `{ "errors": [...] }` and HTTP 422 response for validation failures. It also rescues `ActiveRecord::RecordNotUnique`, converting a concurrent insert race into the same clear duplicate response.

`HistoryPage` loads the API category list once and shares it with add and edit expense forms. The Add Category button opens `CategoryForm` in the existing modal component. A successful request adds the response to the alphabetized shared state, closes only the category dialog, and changes the expense form's selected category ID. A failed request preserves the input, displays the backend message, and keeps the dialog open. Submit buttons are disabled during their requests.

The modal and form-control updates provide an accessible title, associated labels and errors, initial and restored focus, a focus trap, overlay and Escape cancellation, and correct behavior for a category dialog nested inside an expense dialog.

There is no ownership scope to apply because the repository has no user, account, team, tenant, or authentication layer. Adding an identity system solely for this endpoint would be inconsistent with all existing expense endpoints; this constraint is listed under follow-up work.

## BONUS-001: Future-Date Validation

`useExpenseForm` initializes `date` with `formatDate(new Date())` only when no `initialData.date` value was supplied. `ExpenseForm` sets the HTML date input's `max` to the same local calendar date. The form's custom validation also returns `Expense date cannot be in the future.` and keeps the entered value available for correction.

`Expense` validates all persistence paths with `date <= Date.current`. Because this is a model validation, direct API posts and updates cannot bypass it. Invalid create and update requests use the existing HTTP 422 error response. Today's date and earlier dates remain valid.

## Data Flow

1. Creating a category: `CategoryForm` calls `createCategory` → `POST /api/categories` normalizes and saves through `Category` → the returned ID/name is appended to `HistoryPage` state → `ExpenseForm` selects that ID.
2. Creating an expense: `useExpenseForm` performs client checks → `createExpense` sends the selected `category_id` and expense date → `Expense` enforces the server date rule → the modal closes and History reloads the selected month.
3. Loading history: `HistoryPage` requests a year/month → `Api::ExpensesController#index` filters on `expenses.date` → `Expense.recent_first` applies date, creation-time, and ID ordering → the ordered response feeds the table and its in-memory pagination.
4. Synchronizing open views: a successful mutation refreshes its current page and publishes a storage notification to other same-origin tabs. Every History view also polls cache-busted server data on a fixed three-second interval and whenever it regains focus or visibility. Independent expense and category request guards prevent a slow response from creating a polling backlog or blocking the other resource.

## Tests Added or Updated

Backend model and request coverage was added in the spec files listed above.

Commands and results:

- `./run-linux.sh check`: passed against the Docker Compose stack. It prepared an isolated MySQL test database, completed 25 RSpec examples with 0 failures, inspected 31 Ruby files with no RuboCop offenses, and completed the TypeScript/Vite production build.
- `git diff --check`: passed.
- The frontend has no configured automated test or lint script.

Browser verification used the real Vite application and Rails/MySQL Docker services. It confirmed that all 10 seeded categories load in the selector. Two simultaneous History views then confirmed that creating and deleting a temporary expense in one view updated the second view without reloading it; the original total and three records were restored after cleanup.

## Manual Verification

### BUG-001

1. Create expenses with today's date, yesterday's date, and an older date in a nonchronological creation order.
2. Open the matching Expense History month.
3. Confirm newest expense dates appear first and a newly entered old receipt appears in its date position.
4. Create two records with the same expense date and confirm repeated reloads retain their creation-time/ID order.

### FEATURE-001

1. Open Add Expense and select Add Category.
2. Enter `  Pet Care  ` and submit.
3. Confirm the category dialog closes, `Pet Care` appears in the selector, and it is selected.
4. Open Add Category again and submit `pet care`; confirm the dialog remains open with `Name has already been taken` and the typed value remains.
5. Submit a whitespace-only name and confirm the required-name error is associated with the input.
6. Restart the backend and confirm the custom category and existing expenses remain; the seed script no longer deletes them.

### BONUS-001

1. Open Add Expense and confirm Date contains local today and the picker does not allow a later date.
2. Submit today and a past date; confirm both save.
3. Manually post tomorrow to `POST /api/expenses`; confirm HTTP 422 with `Date cannot be in the future`.
4. Attempt to update an existing expense to tomorrow through `PUT /api/expenses/:id`; confirm HTTP 422 and that the stored date is unchanged.

## Migration and Rollback Notes

No new schema migration is required. Apply the repository's existing migrations normally with `bin/rails db:migrate` or `docker compose exec backend bundle exec rails db:migrate`.

The category table, 100-character name column, case-insensitive MySQL collation, unique name index, and expense foreign key already exist in `backend/db/schema.rb`. The bootstrap SQL change affects only newly initialized MySQL volumes and delegates table creation to those Rails migrations. It does not alter existing database data. The seed change is non-destructive and idempotent.

Application rollback consists of reverting the model, controller, route, frontend, seed, and bootstrap changes; there is no new database migration to reverse.

## Known Limitations or Follow-Up Work

- Authentication and per-user/tenant authorization are not present anywhere in the repository. A future authentication project should protect category and expense mutations together and add ownership scoping consistently.
