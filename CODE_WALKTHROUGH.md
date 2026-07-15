# Beginner Code Walkthrough: TypeScript, TSX, Ruby, and Rails

This guide explains the implemented code for someone who is new to TypeScript (`.ts`), React TypeScript (`.tsx`), Ruby (`.rb`), and Rails. It follows the real files in this repository and explains both the syntax and the application logic.

The goal is not to memorize every symbol. Start by understanding the path that data follows:

```text
React form
  -> frontend API function
  -> HTTP JSON request
  -> Rails route
  -> Rails controller
  -> Active Record model
  -> MySQL
  -> JSON response
  -> React state
  -> summary, calendar, and table
```

## Table of Contents

1. [File Extensions](#file-extensions)
2. [TypeScript and React Syntax You Will See](#typescript-and-react-syntax-you-will-see)
3. [Ruby and Rails Syntax You Will See](#ruby-and-rails-syntax-you-will-see)
4. [Backend Walkthrough](#backend-walkthrough)
5. [Frontend Walkthrough](#frontend-walkthrough)
6. [Complete Request Examples](#complete-request-examples)
7. [Testing Code](#testing-code)
8. [How to Debug This Application](#how-to-debug-this-application)
9. [Suggested Learning Order](#suggested-learning-order)
10. [Glossary](#glossary)

## File Extensions

### `.rb`

`.rb` is a Ruby source file. Rails models, controllers, routes, seeds, and tests in this project are Ruby.

Examples:

- `backend/app/models/expense.rb`
- `backend/app/controllers/api/expenses_controller.rb`
- `backend/spec/models/expense_spec.rb`

### `.ts`

`.ts` is TypeScript. TypeScript is JavaScript with compile-time type checking.

Examples:

- `frontend/src/types.ts`
- `frontend/src/services/api.ts`
- `frontend/src/utils/dataSync.ts`

### `.tsx`

`.tsx` is TypeScript that is allowed to contain JSX. JSX is the HTML-like syntax returned by React components.

Example:

```tsx
return <Button onClick={handleClick}>Save</Button>;
```

This is not an HTML file. Vite and the React compiler transform it into JavaScript that creates DOM elements.

Examples:

- `frontend/src/pages/HistoryPage.tsx`
- `frontend/src/components/ExpenseForm.tsx`
- `frontend/src/components/MonthlyExpenseCalendar.tsx`

## TypeScript and React Syntax You Will See

### `interface`

An interface describes the required shape of an object. It does not create an object at runtime.

```typescript
interface Category {
  id: number;
  name: string;
}
```

This means a `Category` value must have a numeric `id` and string `name`.

```typescript
const valid: Category = { id: 1, name: "Food" };
```

The TypeScript compiler would reject `{ name: "Food" }` because `id` is missing.

### Type annotations

The part after `:` describes a type:

```typescript
const count: number = 3;
const name: string = "Food";
const categories: Category[] = [];
```

`Category[]` means "an array of Category objects."

### Function parameter and return types

```typescript
function formatName(name: string): string {
  return name.trim();
}
```

- `name: string` says the input must be a string.
- `: string` after the parentheses says the function returns a string.

### Arrow functions

These two functions are similar:

```typescript
function add(a: number, b: number) {
  return a + b;
}

const add = (a: number, b: number) => a + b;
```

React code frequently uses the second form.

### `Promise` and `async`/`await`

HTTP requests finish later, so they return promises.

```typescript
async function loadCategories(): Promise<Category[]> {
  const response = await fetch("/api/categories");
  return response.json();
}
```

- `async` makes the function return a promise.
- `await` pauses that function until the promise settles.
- It does not freeze the browser; other browser work continues.
- `Promise<Category[]>` means the final successful value is a category array.

### Generics: `<Type>`

Angle brackets often tell a reusable function which type it should use.

```typescript
const [categories, setCategories] = useState<Category[]>([]);
```

`useState` is generic. `<Category[]>` says that this state stores only category arrays.

### Optional properties and optional chaining

```typescript
initialData?: Partial<ExpenseFormData>;
initialData?.date;
```

- `?` on a property means it may be absent.
- `initialData?.date` returns `undefined` instead of crashing when `initialData` is absent.

### `Partial<T>`

`Partial<ExpenseFormData>` makes every property optional. It is useful for edit forms and update requests where only some values may be supplied.

### Nullish coalescing: `??`

```typescript
date: initialData?.date ?? formatDate(new Date())
```

Use the value on the left unless it is `null` or `undefined`. Otherwise use the right side.

This is better than `||` when empty strings or zero are meaningful values.

### Object spread: `...`

```typescript
setFormData((previous) => ({ ...previous, date: newDate }));
```

This creates a new object containing every previous field, then replaces `date`. React state should be replaced rather than mutated directly.

### Array helpers

```typescript
categories.map((category) => category.name);
expenses.filter((expense) => expense.amount > 100);
expenses.reduce((total, expense) => total + expense.amount, 0);
```

- `map` converts every item into another value.
- `filter` keeps matching items.
- `reduce` combines many items into one value.

### React state: `useState`

```typescript
const [isOpen, setIsOpen] = useState(false);
```

- `isOpen` is the current state.
- `setIsOpen` changes it and asks React to rerender.
- `false` is its initial value.

Never do `isOpen = true`; state must be changed with its setter.

### Mutable values: `useRef`

```typescript
const requestId = useRef(0);
requestId.current += 1;
```

A ref survives rerenders, but changing it does not cause a rerender. This project uses refs to track request sequence numbers.

### Side effects: `useEffect`

```typescript
useEffect(() => {
  void loadCategories();
}, [loadCategories]);
```

An effect runs after React renders. The dependency array tells React when to rerun it.

An effect may return a cleanup function:

```typescript
useEffect(() => {
  const timer = window.setInterval(refresh, 3000);
  return () => window.clearInterval(timer);
}, [refresh]);
```

Cleanup prevents old timers/listeners from accumulating.

### `useCallback`

```typescript
const load = useCallback(async () => {
  // request logic
}, [selectedYear, selectedMonth]);
```

`useCallback` keeps the same function object until a dependency changes. That lets `useEffect` depend on the function without rerunning after every render.

### `void somePromise()`

```typescript
void fetchExpenses();
```

This intentionally starts a promise without awaiting its result in the current function. It communicates that the promise is deliberately fire-and-forget; errors are handled inside `fetchExpenses`.

### JSX conditions

```tsx
{error && <span>{error}</span>}
```

React renders the `<span>` only when `error` is truthy.

```tsx
{isSubmitting ? "Submitting..." : "Submit"}
```

The ternary operator chooses one of two values.

## Ruby and Rails Syntax You Will See

### Classes and inheritance

```ruby
class Api::ExpensesController < ApplicationController
end
```

- `class` defines a class.
- `< ApplicationController` means it inherits controller behavior.
- `Api::` places the class inside the `Api` namespace.

### Method definitions

```ruby
def index
  # method body
end
```

Ruby uses `def` and `end`; it does not use braces around method bodies.

### Parentheses are often optional

```ruby
Category.order(:name)
Category.order :name
```

Both can be valid Ruby. This project normally keeps parentheses when they improve clarity.

### Symbols

```ruby
:name
:created
:unprocessable_entity
```

A symbol is an immutable identifier. Rails uses symbols for column names, statuses, options, and validation keys.

### Hashes

A Ruby hash is similar to a JavaScript object:

```ruby
{
  id: category.id,
  name: category.name
}
```

Rails turns this hash into JSON when passed to `render json:`.

### Blocks

```ruby
categories.map { |category| format_category(category) }
```

The code between `{ ... }` is a block. `|category|` is the block parameter. This means: for each category, call `format_category`.

Longer blocks normally use `do ... end`:

```ruby
categories.map do |category|
  format_category(category)
end
```

### Predicate methods: `?`

```ruby
Expense.none?
date.blank?
```

Ruby convention gives boolean-returning methods a `?` suffix.

### Dangerous/strict methods: `!`

```ruby
Category.find_or_create_by!
Expense.create!
```

Rails methods ending with `!` usually raise an exception when they fail. This is useful in seeds, where silently skipping invalid data would hide a problem.

### Active Record associations

```ruby
belongs_to :category
has_many :expenses
```

These macros create relationship methods. An expense can call `expense.category`; a category can call `category.expenses`.

### Active Record scopes

```ruby
scope :recent_first, -> { order(date: :desc) }
```

A scope is a reusable database query. Calling `Expense.recent_first` does not sort Ruby objects after loading; it creates SQL `ORDER BY` logic.

### Validations

```ruby
validates :date, presence: true
validate :date_cannot_be_in_future
```

- `validates` uses a built-in validator.
- `validate` calls a custom validation method.
- A record does not save when validation errors exist.

### `private`

Methods below `private` are implementation details and cannot normally be called with an explicit receiver from outside the object.

### Ranges

```ruby
start_date..end_date
```

This inclusive range contains both boundaries. Active Record converts it into a SQL range condition.

### Exceptions and `rescue`

```ruby
def create
  # normal logic
rescue ActiveRecord::RecordNotUnique
  # recovery logic
end
```

`rescue` catches a particular exception. This project uses it to turn a database duplicate race into a normal validation response.

## Backend Walkthrough

### `backend/app/models/category.rb`

```ruby
class Category < ApplicationRecord
  has_many :expenses, dependent: :destroy

  before_validation :normalize_name

  validates :name,
    presence: true,
    length: { maximum: 100 },
    uniqueness: { case_sensitive: false }

  private

  def normalize_name
    self.name = name.strip if name
  end
end
```

Line-by-line meaning:

- `Category < ApplicationRecord`: Category is stored in the database through Active Record.
- `has_many :expenses`: a category owns a collection of related expenses.
- `dependent: :destroy`: deleting a category would also delete its expenses. There is currently no category-delete API.
- `before_validation`: normalize the name before checking its validity.
- `presence: true`: reject `nil` and blank names.
- `maximum: 100`: match the database column limit.
- `case_sensitive: false`: treat `Travel` and `travel` as duplicates.
- `self.name =`: assign the model's `name` property. `self` is required because `name =` alone could be interpreted as a local variable.
- `name.strip if name`: remove surrounding whitespace only when a name exists.

Why normalize before validation? If validation ran first, `"   "` might not be evaluated in its final stored shape, and `" Travel "` might avoid the normal duplicate check.

### `backend/app/models/expense.rb`

```ruby
class Expense < ApplicationRecord
  belongs_to :category

  scope :recent_first, -> { order(date: :desc, created_at: :desc, id: :desc) }

  validates :date, presence: true
  validate :date_cannot_be_in_future

  private

  def date_cannot_be_in_future
    return if date.blank? || date <= Date.current

    errors.add(:date, "cannot be in the future")
  end
end
```

Important logic:

- `belongs_to :category` requires every expense to reference a category.
- `recent_first` becomes an SQL order:
  1. expense date descending;
  2. creation time descending for equal dates;
  3. ID descending when both are equal.
- `return if ...` is a guard clause. Valid dates leave the method early.
- `Date.current` uses Rails' current calendar date.
- `errors.add` makes the record invalid and creates the message `Date cannot be in the future`.

The server validation is essential. HTML restrictions can be bypassed with browser developer tools or a direct HTTP request.

### `backend/app/controllers/api/categories_controller.rb`

#### Index action

```ruby
def index
  categories = Category.order(:name)
  render json: categories.map { |category| format_category(category) }
end
```

1. Ask MySQL for categories ordered by name.
2. Convert each model into a small response hash.
3. Render the array as JSON with HTTP 200.

#### Create action

```ruby
def create
  category = Category.new(category_params)

  if category.save
    render json: format_category(category), status: :created
  else
    render_validation_errors(category)
  end
rescue ActiveRecord::RecordNotUnique
  category.errors.add(:name, :taken)
  render_validation_errors(category)
end
```

1. `Category.new` builds an unsaved record.
2. `category_params` returns only permitted input.
3. `save` runs normalization and validations, then inserts into MySQL.
4. Success returns HTTP 201 (`:created`).
5. Normal invalid data returns HTTP 422.
6. `RecordNotUnique` handles two simultaneous requests that both passed the model check before one database insert won.

#### Strong parameters

```ruby
def category_params
  params.require(:category).permit(:name)
end
```

Rails receives a large parameter object. `require(:category)` demands the outer `category` key. `permit(:name)` allows only `name`, preventing callers from assigning unexpected model attributes.

#### Response formatting

```ruby
def format_category(category)
  {
    id: category.id,
    name: category.name
  }
end
```

Returning an explicit shape prevents Rails from accidentally exposing every database column.

### `backend/app/controllers/api/expenses_controller.rb`

#### Loading history

```ruby
def index
  expenses = Expense.includes(:category).recent_first

  if params[:year].present? && params[:month].present?
    year = params[:year].to_i
    month = params[:month].to_i

    start_date = Date.new(year, month, 1)
    end_date = start_date.end_of_month

    expenses = expenses.where(date: start_date..end_date)
  end

  render json: expenses.map { |expense| format_expense(expense) }
end
```

- `includes(:category)` loads associated categories efficiently and avoids one extra query per expense.
- `.recent_first` adds the model's SQL ordering.
- `params[:year]` reads query parameters such as `?year=2026&month=7`.
- HTTP query parameters are strings; `.to_i` converts them to integers.
- `Date.new(year, month, 1)` creates the first day.
- `end_of_month` calculates the final day, including leap-year behavior.
- `where(date: range)` filters on the business expense date, not `created_at`.

#### Create/update

```ruby
expense = Expense.new(expense_params)

if expense.save
  render json: format_expense(expense), status: :created
else
  render json: { errors: expense.errors.full_messages },
    status: :unprocessable_entity
end
```

`expense.errors.full_messages` turns model errors into human-readable strings for the frontend.

Update uses `Expense.find(params[:id])`, then `expense.update(expense_params)`. Update runs the same model validation, so a historical expense cannot be changed to tomorrow.

#### Serializer method

```ruby
def format_expense(expense)
  {
    id: expense.id,
    description: expense.description,
    amount: expense.amount.to_f,
    category_id: expense.category_id,
    category: expense.category.name,
    date: expense.date.to_s,
    created_at: expense.created_at,
    updated_at: expense.updated_at
  }
end
```

Both `category_id` and `category` are returned:

- the numeric ID lets the edit `<select>` choose the correct option;
- the name is convenient for display in the table/calendar.

### `backend/config/routes.rb`

```ruby
namespace :api do
  resources :expenses, only: [:index, :create, :update, :destroy]
  resources :categories, only: [:index, :create]
end
```

Rails expands these declarations into HTTP routes. `only` prevents routes for unsupported actions.

### `backend/db/seeds.rb`

```ruby
created_categories = categories.map do |cat_name|
  Category.find_or_create_by!(name: cat_name)
end
```

`map` returns the actual category records. `find_or_create_by!` reuses existing categories, so restarting the backend does not duplicate them.

```ruby
generate_sample_expenses = Expense.none?
```

Sample expenses are generated only for an empty expense table. Existing user data therefore survives repeated `db:seed` calls.

## Frontend Walkthrough

### `frontend/src/types.ts`

```typescript
export interface Expense {
  id: number;
  amount: number;
  description: string;
  category_id: number;
  category: string;
  date: string;
  created_at: string;
  updated_at: string;
}
```

This mirrors the JSON returned by Rails. `export` allows other files to import the interface.

```typescript
export interface ExpenseFormData {
  amount: string;
  description: string;
  categoryId: string;
  date: string;
}
```

Why are `amount` and `categoryId` strings in form state?

HTML inputs and selects provide `event.target.value` as strings. Converting only at the API boundary keeps controlled React inputs simple.

### `frontend/src/services/api.ts`

#### Base URL

```typescript
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const API_BASE_URL = `${API_URL.replace(/\/$/, "")}/api`;
```

- `import.meta.env` is how Vite exposes environment variables.
- `||` uses localhost when no environment value exists.
- `replace(/\/$/, "")` removes one trailing slash.
- Backticks create a template string.

#### Error extraction

```typescript
async function apiError(response: Response, fallbackMessage: string) {
  try {
    const payload = (await response.json()) as {
      errors?: string[];
      error?: string;
    };

    if (payload.errors?.length) {
      return new Error(payload.errors.join(" "));
    }
  } catch {
    // response was not usable JSON
  }

  return new Error(fallbackMessage);
}
```

`as { ... }` is a type assertion: the code tells TypeScript which JSON fields it expects. `errors?.length` safely checks an optional array. `join(" ")` combines Rails error messages for form display.

#### Uncached reads

```typescript
const response = await fetch(
  `${API_BASE_URL}/expenses?year=${year}&month=${month}&refresh=${Date.now()}`,
  { cache: "no-store" },
);
```

The timestamp makes each URL unique, and `no-store` tells the browser not to serve a cached response. This is important for three-second polling.

#### Creating an expense

```typescript
const expenseData = {
  description: data.description,
  amount: data.amount,
  category_id: Number(data.categoryId),
  date: data.date,
};
```

This converts frontend camelCase `categoryId` into Rails snake_case `category_id` and changes the select string into a number.

```typescript
body: JSON.stringify({ expense: expenseData })
```

Rails strong parameters expect an outer `expense` key. `JSON.stringify` converts the JavaScript object into request text.

#### Partial update object

```typescript
const expenseData = {
  ...(data.amount !== undefined && { amount: data.amount }),
  ...(data.categoryId !== undefined && {
    category_id: Number(data.categoryId),
  }),
};
```

When the condition is true, that small object is spread into the payload. When false, the field is omitted. This prevents an absent update field from overwriting stored data.

### `frontend/src/hooks/useExpenseForm.ts`

#### Initial values

```typescript
const initialFormData = (): ExpenseFormData => ({
  amount: initialData?.amount ?? "",
  description: initialData?.description ?? "",
  categoryId: initialData?.categoryId ?? "",
  date: initialData?.date ?? formatDate(new Date()),
});
```

For a new expense, the strings start empty and date starts today. For editing, the supplied values win.

#### State

```typescript
const [formData, setFormData] = useState<ExpenseFormData>(initialFormData);
const [errors, setErrors] = useState<Partial<ExpenseFormData>>({});
const [submissionError, setSubmissionError] = useState("");
const [isSubmitting, setIsSubmitting] = useState(false);
```

There are separate states for values, field errors, server/general errors, and loading state.

#### Changing one field

```typescript
const handleChange = (field: keyof ExpenseFormData, value: string) => {
  setFormData((previous) => ({ ...previous, [field]: value }));
};
```

`keyof ExpenseFormData` means `field` can only be a valid form key. `[field]` is a computed property name, so the same function updates amount, description, category, or date.

#### Future-date comparison

```typescript
if (formData.date > formatDate(new Date())) {
  newErrors.date = "Expense date cannot be in the future.";
}
```

Both strings use `YYYY-MM-DD`. In that format, alphabetical comparison is also chronological comparison.

#### Submit lifecycle

```typescript
if (!validateForm()) return;

setIsSubmitting(true);
try {
  await onSubmit(formData);
  setFormData(initialFormData());
} catch (error) {
  setSubmissionError(
    error instanceof Error ? error.message : "Failed to save expense.",
  );
} finally {
  setIsSubmitting(false);
}
```

- Guard invalid forms.
- Disable duplicate submission.
- Wait for the parent/API operation.
- Reset only after success.
- Preserve values and display an error after failure.
- `finally` always runs, whether success or failure.

### `frontend/src/components/CategoryForm.tsx`

This component receives functions through props:

```typescript
interface CategoryFormProps {
  onSubmit: (name: string) => Promise<void>;
  onCancel: () => void;
}
```

The component does not know how HTTP works. It only knows that the parent gives it an async submit function. This separation makes the component focused and reusable.

```typescript
if (!name.trim()) {
  setError("Category name is required.");
  return;
}
```

This provides immediate feedback, while Rails still performs authoritative validation.

The input uses `maxLength={100}` to match the database/model limit and `autoFocus` so typing can begin immediately.

### `frontend/src/components/ExpenseForm.tsx`

#### Category options

```typescript
const categoryOptions = categories.map((category) => ({
  value: category.id.toString(),
  label: category.name,
}));
```

The reusable `SelectBox` expects `{ value, label }`. IDs become strings for the HTML option value.

#### Create and select a category

```typescript
const handleCreateCategory = async (name: string) => {
  const category = await onCreateCategory(name);
  handleChange("categoryId", category.id.toString());
  setIsCategoryModalOpen(false);
};
```

The category modal closes only after the server has created the category. Its returned ID becomes the current expense selection.

#### Date input

```tsx
<TextField
  type="date"
  value={formData.date}
  max={formatDate(new Date())}
  onChange={(event) => handleChange("date", event.target.value)}
/>
```

This is a controlled input: React state is the displayed value, and every browser change updates that state.

### `frontend/src/pages/HistoryPage.tsx`

This is the page-level coordinator. Smaller components display data, but HistoryPage decides when to load and refresh it.

#### Typed collection state

```typescript
const [expenses, setExpenses] = useState<Expense[]>([]);
const [availableCategories, setAvailableCategories] = useState<Category[]>([]);
```

The page begins with empty arrays and fills them after requests finish.

#### Request sequence IDs

```typescript
const expenseRequestId = useRef(0);

const fetchExpenses = useCallback(async (showLoading = true) => {
  const requestId = ++expenseRequestId.current;
  const data = await getExpenses(selectedYear, selectedMonth);

  if (requestId === expenseRequestId.current) {
    setExpenses(data);
  }
}, [selectedYear, selectedMonth]);
```

The `++` increments first and returns the new number. Only the newest request may update state.

Why? A July request could be slow. If the user switches to August and the August request finishes first, the later July response must not replace the August screen.

#### Loading categories after mount

```typescript
useEffect(() => {
  void loadCategories();
}, [loadCategories]);
```

The page renders first, then the effect starts the request.

#### Independent polling guards

```typescript
let expenseRefreshInProgress = false;
let categoryRefreshInProgress = false;
```

If an expense request takes longer than three seconds, the next expense tick is skipped. Categories have a separate flag, so a slow category request does not stop expense refresh.

#### Poll interval and cleanup

```typescript
const refreshInterval = window.setInterval(
  refreshData,
  DATA_REFRESH_INTERVAL_MS,
);

return () => {
  window.clearInterval(refreshInterval);
};
```

The complete cleanup also removes focus, visibility, and storage listeners. Cleanup is crucial because the effect is recreated when the selected month changes.

#### Adding a new category safely

```typescript
const category = await createCategory(name);
categoryRequestId.current += 1;

setAvailableCategories((currentCategories) =>
  [...currentCategories, category].sort((left, right) =>
    left.name.localeCompare(right.name),
  ),
);
```

- Incrementing the request ID invalidates an older category GET request.
- `[...currentCategories, category]` creates a new array.
- `localeCompare` sorts names alphabetically.
- The setter callback receives the latest state, avoiding stale state captured earlier.

#### Summary calculation

```typescript
const categoryData = expenses.reduce((accumulator, expense) => {
  const category = expense.category || "Uncategorized";

  if (!accumulator[category]) {
    accumulator[category] = { category, amount: 0, count: 0 };
  }

  accumulator[category].amount += Number(expense.amount);
  accumulator[category].count += 1;
  return accumulator;
}, {} as Record<string, { category: string; amount: number; count: number }>);
```

`reduce` walks through expenses and builds one summary object per category. `Record<string, ...>` describes an object whose keys are category names.

### `frontend/src/utils/dataSync.ts`

```typescript
export type DataResource = "expenses" | "categories";
```

This union type allows exactly two strings. A typo such as `"expense"` would fail TypeScript compilation.

```typescript
window.localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
```

Writing localStorage triggers a `storage` event in other same-origin tabs. The message includes a random nonce so two quick writes still have different values.

```typescript
window.addEventListener("storage", handleStorage);
return () => window.removeEventListener("storage", handleStorage);
```

The function returns an unsubscribe function, following a common event-subscription pattern.

Polling remains the fallback if storage is unavailable or if data changes in a different browser/session.

### `frontend/src/components/MonthlyExpenseCalendar.tsx`

#### Calendar dimensions

```typescript
const firstWeekday = new Date(year, month - 1, 1).getDay();
const daysInMonth = getDaysInMonth(year, month);
const occupiedCells = firstWeekday + daysInMonth;
const trailingCells = (7 - (occupiedCells % 7)) % 7;
```

JavaScript months are zero-based, so January is 0 and `month - 1` is required.

- `getDay()` returns 0 for Sunday through 6 for Saturday.
- Leading empty cells place day 1 under the right weekday.
- `% 7` is remainder arithmetic.
- The final `% 7` prevents adding seven trailing cells when the month already ends on a complete week.

#### Grouping by day

```typescript
const expensesByDay = expenses.reduce((grouped, expense) => {
  const day = Number(expense.date.slice(8, 10));
  const dayExpenses = grouped.get(day) ?? [];
  dayExpenses.push(expense);
  grouped.set(day, dayExpenses);
  return grouped;
}, new Map<number, Expense[]>());
```

`Map<number, Expense[]>` maps a day number to an expense array.

The code slices `YYYY-MM-DD` instead of calling `new Date(date).getDate()`. Parsing a date-only string as UTC can show the previous local day in some timezones. Reading the day directly preserves the server's calendar value.

#### Daily total

```typescript
const dailyTotal = dayExpenses.reduce(
  (sum, expense) => sum + Number(expense.amount),
  0,
);
```

The initial total is 0. Each amount is added to it.

Only three expense previews are rendered with `slice(0, MAX_VISIBLE_EXPENSES)`. The remaining count is displayed as `+N more`, preventing busy days from making one calendar row extremely tall.

### `frontend/src/components/CalendarExpenseTable.tsx`

Pagination is calculated with array indexes:

```typescript
const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
const endIndex = startIndex + ITEMS_PER_PAGE;
const currentExpenses = expenses.slice(startIndex, endIndex);
```

Page 1 begins at index 0, which explains `currentPage - 1`.

When editing, the form receives:

```typescript
categoryId: editingExpense.category_id.toString()
```

The backend ID is numeric, but the select value must be a string.

After update/delete, `onExpenseUpdated()` tells HistoryPage to publish a change and reload. The table does not duplicate page-level fetching logic.

### `frontend/src/vibes/Modal.tsx`

Important refs:

```typescript
const dialogRef = useRef<HTMLDivElement>(null);
```

The generic says the ref will point to a `<div>`. It begins as `null` because the DOM node does not exist before rendering.

When opened, the modal:

1. remembers the currently focused element;
2. prevents body scrolling;
3. waits for the dialog DOM using `requestAnimationFrame`;
4. focuses the first form control;
5. restores focus and body overflow during cleanup.

The key handler closes on Escape and wraps Tab/Shift+Tab between the first and last focusable controls. `stopPropagation()` is important when the category dialog is nested inside the expense dialog: Escape closes only the top dialog.

ARIA attributes:

```tsx
role="dialog"
aria-modal="true"
aria-labelledby={titleId}
```

These tell assistive technology that a modal dialog is active and identify its title.

### `frontend/src/vibes/TextField.tsx` and `SelectBox.tsx`

`useId()` creates a unique control ID:

```typescript
const inputId = id || `text-field-${generatedId}`;
```

The label's `htmlFor` matches the input's `id`. Clicking the label focuses the control, and screen readers know which text labels it.

When an error exists:

```tsx
aria-invalid={Boolean(error)}
aria-describedby={error ? errorId : props["aria-describedby"]}
```

`Boolean(error)` converts an empty/nonempty string to false/true. `aria-describedby` connects the control to its error text.

## Complete Request Examples

### Example 1: Create category `Pet Care`

1. User types `  Pet Care  ` in `CategoryForm`.
2. `CategoryForm` calls its `onSubmit(name)` prop.
3. `ExpenseForm` delegates to `HistoryPage.handleCreateCategory`.
4. `createCategory` sends:

```json
{
  "category": {
    "name": "  Pet Care  "
  }
}
```

5. Rails routes `POST /api/categories` to `Api::CategoriesController#create`.
6. `category_params` permits only name.
7. `Category#normalize_name` changes it to `Pet Care`.
8. Model/database uniqueness checks run.
9. Rails responds with `{ "id": 11, "name": "Pet Care" }`.
10. HistoryPage appends and sorts the category.
11. ExpenseForm stores `"11"` in `categoryId` and closes the category modal.

### Example 2: Load July 2026

1. HistoryPage has `selectedYear = 2026`, `selectedMonth = 7`.
2. `getExpenses(2026, 7)` requests `/api/expenses?year=2026&month=7`.
3. Rails creates the range July 1 through July 31.
4. MySQL filters on `expenses.date`.
5. SQL orders by date, created time, and ID descending.
6. React accepts the response only if it is still the latest request.
7. The same expense array drives totals, category breakdown, calendar, and table.

### Example 3: Reject tomorrow

1. The HTML date picker normally blocks tomorrow with `max`.
2. If tomorrow is manually entered, `useExpenseForm` displays an error.
3. If someone bypasses React and posts directly, Rails runs `date_cannot_be_in_future`.
4. Rails returns HTTP 422 and does not insert/update the record.

## Testing Code

RSpec uses a description structure:

```ruby
RSpec.describe Expense, type: :model do
  describe "expense date validation" do
    it "rejects a future date" do
      expense = build(:expense, date: Date.current + 1.day)

      expect(expense).not_to be_valid
      expect(expense.errors[:date]).to include("cannot be in the future")
    end
  end
end
```

- `describe` groups related behavior.
- `it` names one expected behavior.
- `build` creates an unsaved factory object.
- `expect(...).not_to` states the assertion.

Request test example:

```ruby
expect {
  post "/api/categories",
    params: { category: { name: "Pet Care" } },
    as: :json
}.to change(Category, :count).by(1)
```

RSpec executes the block and verifies the database count increased by exactly one.

Run everything with:

```bash
./run-linux.sh check
```

## How to Debug This Application

### Follow one value end to end

For category ID problems, inspect in this order:

1. `ExpenseForm` select value (`categoryId`, string).
2. `createExpense` conversion (`Number(categoryId)`).
3. Network request JSON (`category_id`).
4. `expense_params` permit list.
5. `Expense.belongs_to :category`.
6. Response `category_id`.

### Browser says `Failed to fetch`

This usually means no HTTP response was available, not a form validation problem.

```bash
curl -i http://localhost:3000/up
curl -i http://localhost:3000/api/categories
docker compose logs --tail=200 backend
```

### Data is stale

Check:

- browser Network requests occur every three seconds;
- responses contain a `refresh` query value;
- the selected year/month are correct;
- an older request is not the one shown last;
- the backend query filters `date`, not `created_at`.

### Category is saved but not selected

Check the returned JSON contains `id`, then follow `handleCreateCategory` from HistoryPage into ExpenseForm's `handleChange("categoryId", ...)`.

## Suggested Learning Order

1. Read `frontend/src/types.ts` to learn the data shapes.
2. Read the two Rails models to learn database rules.
3. Read the Rails controllers to see HTTP input/output.
4. Read `frontend/src/services/api.ts` to connect React to Rails.
5. Read `CategoryForm` and `ExpenseForm` for basic React state/props.
6. Read `useExpenseForm` for a reusable hook.
7. Read HistoryPage for effects, polling, and coordination.
8. Read MonthlyExpenseCalendar for array reduction and date math.
9. Read the specs to see the intended behavior in executable form.

Useful safe exercises:

- Change `DATA_REFRESH_INTERVAL_MS` locally and observe Network requests.
- Add `console.log(formData)` inside form submit, then remove it.
- Use Rails console to run `Expense.recent_first.limit(3).pluck(:date)`.
- Add a temporary RSpec example for a same-date ordering case.

## Glossary

| Term | Meaning in this project |
| --- | --- |
| Active Record | Rails library that maps Ruby models to MySQL tables. |
| API | HTTP JSON boundary between React and Rails. |
| Callback | Function passed to another component/function to run later. |
| Component | React function that returns UI. |
| Controlled input | Form input whose value is stored in React state. |
| Effect | React work performed after rendering, such as a request or timer. |
| Generic | Type parameter such as `useState<Category[]>`. |
| Hook | React function beginning with `use` that manages state/effects. |
| Interface | TypeScript description of an object's shape. |
| JSX | HTML-like React syntax inside `.tsx`. |
| Migration | Versioned Rails database schema change. |
| Model | Ruby class representing persisted data and business rules. |
| Promise | JavaScript object representing future async success/failure. |
| Props | Values/functions passed from a parent React component to a child. |
| Scope | Reusable Active Record database query. |
| Serializer | Code that chooses the JSON shape returned by an API. |
| State | Data owned by a React component that causes rerender when changed. |
| Strong parameters | Rails allowlist for request fields. |
| TSX | TypeScript file containing React JSX. |
