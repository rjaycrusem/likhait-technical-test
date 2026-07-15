import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  getExpenses,
  createExpense,
  createCategory,
  fetchCategories,
} from "../services/api";
import { Category, Expense, ExpenseFormData } from "../types";
import YearNavigation from "../components/YearNavigation";
import { MonthNavigation } from "../components/MonthNavigation";
import CategoryBreakdown from "../components/CategoryBreakdown";
import { MonthlyExpenseCalendar } from "../components/MonthlyExpenseCalendar";
import { CalendarExpenseTable } from "../components/CalendarExpenseTable";
import { ExpenseForm } from "../components/ExpenseForm";
import { Modal, Button } from "../vibes";
import { COLORS } from "../constants/colors";
import {
  DATA_REFRESH_INTERVAL_MS,
  publishDataChange,
  subscribeToDataChanges,
} from "../utils/dataSync";

const HistoryPage: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [availableCategories, setAvailableCategories] = useState<Category[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const expenseRequestId = useRef(0);
  const categoryRequestId = useRef(0);

  // Get year and month from URL params, default to current date if not provided
  const getInitialYearMonth = () => {
    const params = new URLSearchParams(window.location.search);
    const currentDate = new Date();
    const yearParam = params.get("year");
    const monthParam = params.get("month");

    return {
      year: yearParam ? parseInt(yearParam) : currentDate.getFullYear(),
      month: monthParam ? parseInt(monthParam) : currentDate.getMonth() + 1,
    };
  };

  const initial = getInitialYearMonth();
  const [selectedYear, setSelectedYear] = useState(initial.year);
  const [selectedMonth, setSelectedMonth] = useState(initial.month);

  const fetchExpenses = useCallback(
    async (showLoading = true) => {
      const requestId = ++expenseRequestId.current;
      try {
        if (showLoading) setLoading(true);
        const data = await getExpenses(selectedYear, selectedMonth);
        if (requestId === expenseRequestId.current) setExpenses(data);
      } catch (error) {
        console.error("Error fetching expenses:", error);
      } finally {
        if (requestId === expenseRequestId.current) setLoading(false);
      }
    },
    [selectedYear, selectedMonth],
  );

  const loadCategories = useCallback(async () => {
    const requestId = ++categoryRequestId.current;
    try {
      const categories = await fetchCategories();
      if (requestId === categoryRequestId.current) {
        setAvailableCategories(categories);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  }, []);

  // Update URL when year or month changes
  const updateURL = (year: number, month: number) => {
    const params = new URLSearchParams();
    params.set("year", year.toString());
    params.set("month", month.toString());
    const newURL = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, "", newURL);
  };

  // Initialize URL params if not present
  useEffect(() => {
    updateURL(selectedYear, selectedMonth);
  }, []);

  useEffect(() => {
    void fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    let expenseRefreshInProgress = false;
    let categoryRefreshInProgress = false;

    const refreshExpenses = async () => {
      if (expenseRefreshInProgress) return;

      expenseRefreshInProgress = true;
      try {
        await fetchExpenses(false);
      } finally {
        expenseRefreshInProgress = false;
      }
    };

    const refreshCategories = async () => {
      if (categoryRefreshInProgress) return;

      categoryRefreshInProgress = true;
      try {
        await loadCategories();
      } finally {
        categoryRefreshInProgress = false;
      }
    };

    const unsubscribe = subscribeToDataChanges((resource) => {
      if (resource === "expenses") {
        void refreshExpenses();
      } else {
        void refreshCategories();
      }
    });

    const refreshData = () => {
      void refreshExpenses();
      void refreshCategories();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshData();
    };

    const handleFocus = () => refreshData();

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const refreshInterval = window.setInterval(
      refreshData,
      DATA_REFRESH_INTERVAL_MS,
    );

    return () => {
      unsubscribe();
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(refreshInterval);
    };
  }, [fetchExpenses, loadCategories]);

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    updateURL(year, selectedMonth);
  };

  const handleMonthChange = (month: number) => {
    setSelectedMonth(month);
    updateURL(selectedYear, month);
  };

  const handleAddExpense = async (data: ExpenseFormData) => {
    try {
      await createExpense(data);
      setIsModalOpen(false);
      publishDataChange("expenses");
      void fetchExpenses(false);
    } catch (error) {
      console.error("Error creating expense:", error);
      throw error;
    }
  };

  const handleCreateCategory = async (name: string) => {
    const category = await createCategory(name);
    categoryRequestId.current += 1;
    setAvailableCategories((currentCategories) =>
      [...currentCategories, category].sort((left, right) =>
        left.name.localeCompare(right.name),
      ),
    );
    publishDataChange("categories");
    return category;
  };

  const handleExpenseUpdated = () => {
    publishDataChange("expenses");
    void fetchExpenses(false);
  };

  // Calculate category breakdown
  const categoryData = expenses.reduce(
    (acc, expense) => {
      const category = expense.category || "Uncategorized";
      if (!acc[category]) {
        acc[category] = { category, amount: 0, count: 0 };
      }
      acc[category].amount += Number(expense.amount);
      acc[category].count += 1;
      return acc;
    },
    {} as Record<string, { category: string; amount: number; count: number }>,
  );

  const categories = Object.values(categoryData).sort(
    (a, b) => b.amount - a.amount,
  );
  const total = categories.reduce((sum, cat) => sum + cat.amount, 0);
  const totalCount = categories.reduce((sum, cat) => sum + cat.count, 0);

  const pageStyle: React.CSSProperties = {
    padding: "48px 64px",
    minHeight: "100vh",
    background: COLORS.secondary.s01,
  };

  const headerStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "24px",
    justifyContent: "space-between",
  };

  const leftHeaderStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "24px",
  };

  const titleStyle: React.CSSProperties = {
    fontSize: "40px",
    fontWeight: 700,
    color: COLORS.secondary.s10,
    margin: 0,
    flexShrink: 0,
  };

  const loadingStyle: React.CSSProperties = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "48px",
    fontSize: "18px",
    color: COLORS.secondary.s08,
  };

  return (
    <div style={pageStyle}>
      <div style={headerStyle}>
        <div style={leftHeaderStyle}>
          <h1 style={titleStyle}>Expense History</h1>
          <YearNavigation
            currentYear={selectedYear}
            onYearChange={handleYearChange}
          />
        </div>
        <Button variant="primary" onClick={() => setIsModalOpen(true)}>
          Add Expense
        </Button>
      </div>

      <MonthNavigation
        currentMonth={selectedMonth}
        currentYear={selectedYear}
        onMonthChange={handleMonthChange}
      />

      <div>
        {loading ? (
          <div style={loadingStyle}>Loading...</div>
        ) : (
          <>
            <CategoryBreakdown
              categories={categories}
              total={total}
              totalCount={totalCount}
            />
            <div style={{ marginTop: "32px" }}>
              <MonthlyExpenseCalendar
                year={selectedYear}
                month={selectedMonth}
                expenses={expenses}
              />
            </div>
            <div style={{ marginTop: "32px" }}>
              <h2
                style={{
                  margin: "0 0 12px",
                  color: COLORS.secondary.s10,
                  fontSize: "20px",
                }}
              >
                Expense Details
              </h2>
              <CalendarExpenseTable
                expenses={expenses}
                categories={availableCategories}
                onCreateCategory={handleCreateCategory}
                onExpenseUpdated={handleExpenseUpdated}
              />
            </div>
          </>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add New Expense"
      >
        <ExpenseForm
          categories={availableCategories}
          onCreateCategory={handleCreateCategory}
          onSubmit={handleAddExpense}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default HistoryPage;
