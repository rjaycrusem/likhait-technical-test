/**
 * API service for communicating with the backend
 */

import { Category, Expense, ExpenseFormData } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const API_BASE_URL = `${API_URL.replace(/\/$/, "")}/api`;

async function apiError(response: Response, fallbackMessage: string) {
  try {
    const payload = (await response.json()) as {
      errors?: string[];
      error?: string;
    };

    if (payload.errors?.length) {
      return new Error(payload.errors.join(" "));
    }

    if (payload.error) {
      return new Error(payload.error);
    }
  } catch {
    // Use the operation-specific fallback when the response is not JSON.
  }

  return new Error(fallbackMessage);
}

/**
 * Fetch all expenses
 */
export async function fetchExpenses(): Promise<Expense[]> {
  const response = await fetch(
    `${API_BASE_URL}/expenses?refresh=${Date.now()}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw await apiError(response, "Failed to fetch expenses.");
  }
  return response.json();
}

/**
 * Fetch expenses for a specific year and month
 */
export async function getExpenses(
  year: number,
  month: number,
): Promise<Expense[]> {
  const response = await fetch(
    `${API_BASE_URL}/expenses?year=${year}&month=${month}&refresh=${Date.now()}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw await apiError(response, "Failed to fetch expenses.");
  }
  return response.json();
}

/**
 * Fetch all categories
 */
export async function fetchCategories(): Promise<Category[]> {
  const response = await fetch(
    `${API_BASE_URL}/categories?refresh=${Date.now()}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw await apiError(response, "Failed to fetch categories.");
  }
  return response.json();
}

/**
 * Create a category
 */
export async function createCategory(name: string): Promise<Category> {
  const response = await fetch(`${API_BASE_URL}/categories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ category: { name } }),
  });

  if (!response.ok) {
    throw await apiError(response, "Failed to create category.");
  }

  return response.json();
}

/**
 * Create a new expense
 */
export async function createExpense(data: ExpenseFormData): Promise<Expense> {
  const expenseData = {
    description: data.description,
    amount: data.amount,
    category_id: Number(data.categoryId),
    date: data.date,
  };

  const response = await fetch(`${API_BASE_URL}/expenses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expense: expenseData }),
  });

  if (!response.ok) {
    throw await apiError(response, "Failed to create expense.");
  }

  return response.json();
}

/**
 * Update an existing expense
 */
export async function updateExpense(
  id: number,
  data: Partial<ExpenseFormData>,
): Promise<Expense> {
  const expenseData = {
    ...(data.amount !== undefined && { amount: data.amount }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.categoryId !== undefined && {
      category_id: Number(data.categoryId),
    }),
    ...(data.date !== undefined && { date: data.date }),
  };

  const response = await fetch(`${API_BASE_URL}/expenses/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expense: expenseData }),
  });

  if (!response.ok) {
    throw await apiError(response, "Failed to update expense.");
  }

  return response.json();
}

/**
 * Delete an expense
 */
export async function deleteExpense(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/expenses/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw await apiError(response, "Failed to delete expense.");
  }
}
