import React from "react";
import { COLORS } from "../constants/colors";
import { getCategoryEmoji } from "../constants/categoryEmojis";
import { Expense } from "../types";
import { formatCurrency, getDaysInMonth } from "../utils/expenseUtils";

interface MonthlyExpenseCalendarProps {
  year: number;
  month: number;
  expenses: Expense[];
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_VISIBLE_EXPENSES = 3;

export function MonthlyExpenseCalendar({
  year,
  month,
  expenses,
}: MonthlyExpenseCalendarProps) {
  const monthName = new Intl.DateTimeFormat("en", { month: "long" }).format(
    new Date(year, month - 1, 1),
  );
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = getDaysInMonth(year, month);
  const occupiedCells = firstWeekday + daysInMonth;
  const trailingCells = (7 - (occupiedCells % 7)) % 7;

  const expensesByDay = expenses.reduce((grouped, expense) => {
    const day = Number(expense.date.slice(8, 10));
    const dayExpenses = grouped.get(day) ?? [];
    dayExpenses.push(expense);
    grouped.set(day, dayExpenses);
    return grouped;
  }, new Map<number, Expense[]>());

  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() + 1 === month;

  const calendarStyle: React.CSSProperties = {
    minWidth: "840px",
    display: "grid",
    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
    borderTop: `1px solid ${COLORS.border}`,
    borderLeft: `1px solid ${COLORS.border}`,
  };

  const weekdayStyle: React.CSSProperties = {
    padding: "10px 12px",
    background: COLORS.secondary.s02,
    borderRight: `1px solid ${COLORS.border}`,
    borderBottom: `1px solid ${COLORS.border}`,
    color: COLORS.secondary.s09,
    fontSize: "13px",
    fontWeight: 700,
    textAlign: "center",
  };

  const emptyCellStyle: React.CSSProperties = {
    minHeight: "142px",
    background: COLORS.secondary.s01,
    borderRight: `1px solid ${COLORS.border}`,
    borderBottom: `1px solid ${COLORS.border}`,
  };

  const dayCells = Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1;
    const dayExpenses = expensesByDay.get(day) ?? [];
    const dailyTotal = dayExpenses.reduce(
      (sum, expense) => sum + Number(expense.amount),
      0,
    );
    const isToday = isCurrentMonth && today.getDate() === day;
    const hiddenExpenseCount = Math.max(
      dayExpenses.length - MAX_VISIBLE_EXPENSES,
      0,
    );
    const weekday = WEEKDAYS[(firstWeekday + index) % 7];
    const transactionLabel = `${dayExpenses.length} transaction${
      dayExpenses.length === 1 ? "" : "s"
    }`;

    const dayCellStyle: React.CSSProperties = {
      minHeight: "142px",
      padding: "10px",
      background: isToday ? COLORS.primary.p01 : COLORS.background.main,
      borderRight: `1px solid ${COLORS.border}`,
      borderBottom: `1px solid ${COLORS.border}`,
      boxShadow: isToday ? `inset 0 0 0 2px ${COLORS.primary.p05}` : "none",
      overflow: "hidden",
    };

    return (
      <div
        key={day}
        role="gridcell"
        aria-label={`${weekday}, ${monthName} ${day}, ${year}: ${transactionLabel}, ${formatCurrency(dailyTotal)}`}
        style={dayCellStyle}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            marginBottom: "8px",
          }}
        >
          <span
            style={{
              width: "28px",
              height: "28px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "50%",
              background: isToday ? COLORS.primary.p05 : "transparent",
              color: isToday ? "white" : COLORS.secondary.s10,
              fontWeight: 700,
              fontSize: "14px",
            }}
          >
            {day}
          </span>
          {dayExpenses.length > 0 && (
            <span
              style={{
                color: COLORS.secondary.s09,
                fontSize: "12px",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {formatCurrency(dailyTotal)}
            </span>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
          {dayExpenses.slice(0, MAX_VISIBLE_EXPENSES).map((expense) => (
            <div
              key={expense.id}
              title={`${expense.description} - ${expense.category} - ${formatCurrency(Number(expense.amount))}`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "6px",
                minWidth: 0,
                padding: "5px 7px",
                borderRadius: "5px",
                borderLeft: `3px solid ${COLORS.primary.p05}`,
                background: COLORS.primary.p01,
                color: COLORS.secondary.s10,
                fontSize: "11px",
              }}
            >
              <span
                style={{
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                <span aria-hidden="true">
                  {getCategoryEmoji(expense.category)}{" "}
                </span>
                {expense.description}
              </span>
              <strong style={{ flexShrink: 0 }}>
                {formatCurrency(Number(expense.amount))}
              </strong>
            </div>
          ))}
          {hiddenExpenseCount > 0 && (
            <span
              style={{
                color: COLORS.primary.p07,
                fontSize: "11px",
                fontWeight: 700,
                paddingLeft: "7px",
              }}
            >
              +{hiddenExpenseCount} more
            </span>
          )}
        </div>
      </div>
    );
  });

  return (
    <section
      aria-labelledby="monthly-calendar-heading"
      style={{
        background: COLORS.background.main,
        borderRadius: "12px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "16px",
          padding: "16px 20px",
          borderBottom: `1px solid ${COLORS.border}`,
        }}
      >
        <h2
          id="monthly-calendar-heading"
          style={{
            margin: 0,
            color: COLORS.secondary.s10,
            fontSize: "20px",
          }}
        >
          Monthly Calendar
        </h2>
        <span style={{ color: COLORS.secondary.s08, fontSize: "14px" }}>
          {monthName} {year}
        </span>
      </div>

      <div style={{ overflowX: "auto" }}>
        <div role="grid" aria-label={`${monthName} ${year}`} style={calendarStyle}>
          {WEEKDAYS.map((weekday) => (
            <div key={weekday} role="columnheader" style={weekdayStyle}>
              {weekday}
            </div>
          ))}
          {Array.from({ length: firstWeekday }, (_, index) => (
            <div
              key={`leading-${index}`}
              role="gridcell"
              aria-hidden="true"
              style={emptyCellStyle}
            />
          ))}
          {dayCells}
          {Array.from({ length: trailingCells }, (_, index) => (
            <div
              key={`trailing-${index}`}
              role="gridcell"
              aria-hidden="true"
              style={emptyCellStyle}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
