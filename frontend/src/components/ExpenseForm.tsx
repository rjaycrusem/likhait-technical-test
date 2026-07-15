/**
 * Form component for adding/editing expenses
 */

import React, { useState } from "react";
import { Category, ExpenseFormData } from "../types";
import { TextField, SelectBox, Button, Modal } from "../vibes";
import { useExpenseForm } from "../hooks/useExpenseForm";
import { formatDate } from "../utils/expenseUtils";
import { COLORS } from "../constants/colors";
import { CategoryForm } from "./CategoryForm";

interface ExpenseFormProps {
  initialData?: Partial<ExpenseFormData>;
  categories: Category[];
  onCreateCategory: (name: string) => Promise<Category>;
  onSubmit: (data: ExpenseFormData) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

export function ExpenseForm({
  initialData,
  categories,
  onCreateCategory,
  onSubmit,
  onCancel,
  submitLabel = "Add Expense",
}: ExpenseFormProps) {
  const {
    formData,
    errors,
    submissionError,
    isSubmitting,
    handleChange,
    handleSubmit,
  } = useExpenseForm({
    initialData,
    onSubmit,
  });
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const formStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  };

  const buttonGroupStyle: React.CSSProperties = {
    display: "flex",
    gap: "0.5rem",
    marginTop: "0.5rem",
  };

  const categoryOptions = categories.map((category) => ({
    value: category.id.toString(),
    label: category.name,
  }));

  const handleCreateCategory = async (name: string) => {
    const category = await onCreateCategory(name);
    handleChange("categoryId", category.id.toString());
    setIsCategoryModalOpen(false);
  };

  return (
    <>
      <form onSubmit={handleSubmit} style={formStyle} noValidate>
        <TextField
          label="Amount"
          type="number"
          step="0.01"
          placeholder="0.00"
          value={formData.amount}
          onChange={(e) => handleChange("amount", e.target.value)}
          error={errors.amount}
          autoFocus
          fullWidth
          required
        />

        <TextField
          label="Description"
          type="text"
          placeholder="Enter description"
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
          error={errors.description}
          fullWidth
          required
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto",
            alignItems: "end",
            gap: "0.5rem",
          }}
        >
          <SelectBox
            label="Category"
            options={categoryOptions}
            value={formData.categoryId}
            onChange={(e) => handleChange("categoryId", e.target.value)}
            error={errors.categoryId}
            fullWidth
            required
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsCategoryModalOpen(true)}
            aria-haspopup="dialog"
          >
            Add Category
          </Button>
        </div>

        <TextField
          label="Date"
          type="date"
          value={formData.date}
          max={formatDate(new Date())}
          onChange={(e) => handleChange("date", e.target.value)}
          error={errors.date}
          fullWidth
          required
        />

        {submissionError && (
          <div
            role="alert"
            style={{ fontSize: "0.875rem", color: COLORS.danger }}
          >
            {submissionError}
          </div>
        )}

        <div style={buttonGroupStyle}>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            fullWidth
          >
            {isSubmitting ? "Submitting..." : submitLabel}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>

      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Add Expense Category"
      >
        <CategoryForm
          onSubmit={handleCreateCategory}
          onCancel={() => setIsCategoryModalOpen(false)}
        />
      </Modal>
    </>
  );
}
